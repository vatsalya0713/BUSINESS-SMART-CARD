import type { Card3DFace, TexCoord4, Vec3 } from "./card-3d-geometry";
import {
  U3D_AC_CONTEXT_BASE_SHADING_ID,
  U3D_AC_MAX_RANGE,
  U3D_AC_STATIC_FULL,
  U3D_BLOCK,
  U3DDynamicHistogram,
  swapBits8,
} from "./u3d-encoder";

const SWAP8_NIBBLE = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15] as const;
const READ_COUNT_LUT = [4, 3, 2, 2, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0] as const;
const FAST_NOT_MASK = [0xffffffff, 0x7fff7fff, 0x3fff3fff, 0x1fff1fff, 0x0fff0fff] as const;
const HALF_MASK = 0x80008000;
const NOT_HALF_MASK = 0x7fff7fff;
const QUARTER_MASK = 0x40004000;
const NOT_THREE_QUARTER_MASK = 0x3fff3fff;

/**
 * Inverse ECMA-363 Section 10 compressed bitstream reader matching `CIFXBitStreamX`
 * to round-trip validate encoded `0xFFFFFF3B` continuation blocks.
 */
export class U3DBitStreamReader {
  private readonly words: Uint32Array;
  private wordPos = 0;
  private bitOffset = 0;
  private local = 0;
  private localNext = 0;
  private high = 0x0000ffff;
  private low = 0x00000000;
  private underflow = 0;
  private code = 0;
  private readonly histograms = new Map<number, U3DDynamicHistogram>();

  constructor(bytes: Uint8Array) {
    const wordCount = Math.ceil(bytes.length / 4) + 6;
    this.words = new Uint32Array(wordCount);
    const padded = new Uint8Array(wordCount * 4);
    padded.set(bytes);
    const view = new DataView(padded.buffer);
    for (let i = 0; i < wordCount; i += 1) {
      this.words[i] = view.getUint32(i * 4, true);
    }
    this.getLocal();
  }

  private getLocal(): void {
    this.local = this.words[this.wordPos] ?? 0;
    this.localNext = this.words[this.wordPos + 1] ?? 0;
  }

  private incrementPosition(): void {
    this.wordPos += 1;
    this.local = this.localNext;
    this.localNext = this.words[this.wordPos + 1] ?? 0;
  }

  private getBitCount(): number {
    return (this.wordPos << 5) + this.bitOffset;
  }

  private seekToBit(position: number): void {
    this.wordPos = position >>> 5;
    this.bitOffset = position & 0x1f;
    this.getLocal();
  }

  private readBit(): number {
    const v = (this.local >>> this.bitOffset) & 1;
    this.bitOffset += 1;
    if (this.bitOffset >= 32) {
      this.bitOffset -= 32;
      this.incrementPosition();
    }
    return v;
  }

  private read15Bits(): number {
    let uValue = (this.local >>> this.bitOffset) >>> 0;
    if (this.bitOffset > 17) {
      uValue = (uValue | ((this.localNext << (32 - this.bitOffset)) >>> 0)) >>> 0;
    }
    uValue = (uValue + uValue) >>> 0;
    const swapped =
      SWAP8_NIBBLE[(uValue >>> 12) & 0xf]! |
      (SWAP8_NIBBLE[(uValue >>> 8) & 0xf]! << 4) |
      (SWAP8_NIBBLE[(uValue >>> 4) & 0xf]! << 8) |
      (SWAP8_NIBBLE[uValue & 0xf]! << 12);

    this.bitOffset += 15;
    if (this.bitOffset >= 32) {
      this.bitOffset -= 32;
      this.incrementPosition();
    }
    return swapped & 0x7fff;
  }

  private getDynamicHistogram(context: number): U3DDynamicHistogram {
    let hist = this.histograms.get(context);
    if (!hist) {
      hist = new U3DDynamicHistogram();
      this.histograms.set(context, hist);
    }
    return hist;
  }

  private refillCodeWord(): void {
    const pos = this.getBitCount();
    this.code = this.readBit();
    this.bitOffset += this.underflow;
    while (this.bitOffset >= 32) {
      this.bitOffset -= 32;
      this.incrementPosition();
    }
    const temp = this.read15Bits();
    this.code = ((this.code << 15) | temp) >>> 0;
    this.seekToBit(pos);
  }

  private advanceDecodeState(newLow: number, newHigh: number): void {
    let state = (((newLow & 0xffff) << 16) | (newHigh & 0xffff)) >>> 0;
    let bitCount = READ_COUNT_LUT[(((newLow >>> 12) ^ (newHigh >>> 12)) & 0xf)]!;
    state = ((state & FAST_NOT_MASK[bitCount]!) << bitCount) >>> 0;
    state = (state | ((1 << bitCount) - 1)) >>> 0;

    const bitCount2 = READ_COUNT_LUT[(((state >>> 12) ^ (state >>> 28)) & 0xf)]!;
    state = ((state & FAST_NOT_MASK[bitCount2]!) << bitCount2) >>> 0;
    bitCount += bitCount2;
    state = (state | ((1 << bitCount2) - 1)) >>> 0;

    let masked = (HALF_MASK & state) >>> 0;
    while (masked === 0 || masked === HALF_MASK) {
      state = (((NOT_HALF_MASK & state) << 1) | 1) >>> 0;
      masked = (HALF_MASK & state) >>> 0;
      bitCount += 1;
    }

    const savedBits = masked >>> 0;
    if (bitCount > 0) {
      bitCount += this.underflow;
      this.underflow = 0;
    }

    let qMasked = (QUARTER_MASK & state) >>> 0;
    let extraUnderflow = 0;
    while (qMasked === 0x40000000) {
      state = (((state & NOT_THREE_QUARTER_MASK) << 1) | 1) >>> 0;
      qMasked = (QUARTER_MASK & state) >>> 0;
      extraUnderflow += 1;
    }

    this.underflow += extraUnderflow;
    state = (state | savedBits) >>> 0;
    this.low = (state >>> 16) & 0xffff;
    this.high = state & 0xffff;

    this.bitOffset += bitCount;
    while (this.bitOffset >= 32) {
      this.bitOffset -= 32;
      this.incrementPosition();
    }
  }

  private readSymbolStatic(context: number): number {
    this.refillCodeWord();
    const numSymbols = context - U3D_AC_STATIC_FULL;
    const totalCumFreq = numSymbols;
    const range = this.high + 1 - this.low;
    const codeCumFreq = Math.floor((totalCumFreq * (1 + this.code - this.low) - 1) / range);
    const value = codeCumFreq + 1;
    const valueCumFreq = value - 1;
    const newHigh = (this.low - 1 + Math.floor((range * (valueCumFreq + 1)) / totalCumFreq)) & 0xffff;
    const newLow = (this.low + Math.floor((range * valueCumFreq) / totalCumFreq)) & 0xffff;
    this.advanceDecodeState(newLow, newHigh);
    return value;
  }

  private readSymbolDynamic(context: number): number {
    this.refillCodeWord();
    const hist = this.getDynamicHistogram(context);
    const totalCumFreq = hist.getTotalSymbolFreq();
    const range = this.high + 1 - this.low;
    const codeCumFreq = Math.floor((totalCumFreq * (1 + this.code - this.low) - 1) / range);
    const value = hist.getSymbolFromFreq(codeCumFreq);
    const valueCumFreq = hist.getCumSymbolFreq(value);
    const valueFreq = hist.getSymbolFreq(value);
    const newHigh = (this.low - 1 + Math.floor((range * (valueCumFreq + valueFreq)) / totalCumFreq)) & 0xffff;
    const newLow = (this.low + Math.floor((range * valueCumFreq) / totalCumFreq)) & 0xffff;
    hist.addSymbol(value);
    this.advanceDecodeState(newLow, newHigh);
    return value;
  }

  readU8(): number {
    if (this.high === 0x0000ffff && this.low === 0 && this.underflow === 0) {
      let uValue = (this.local >>> this.bitOffset) >>> 0;
      if (this.bitOffset > 24) {
        uValue = (uValue | ((this.localNext << (32 - this.bitOffset)) >>> 0)) >>> 0;
      }
      this.bitOffset += 8;
      if (this.bitOffset >= 32) {
        this.bitOffset -= 32;
        this.incrementPosition();
      }
      return uValue & 0xff;
    }
    const sym = this.readSymbolStatic(U3D_AC_STATIC_FULL + 256);
    return swapBits8(sym - 1);
  }

  readU16(): number {
    const lo = this.readU8();
    const hi = this.readU8();
    return lo | (hi << 8);
  }

  readU32(): number {
    const lo = this.readU16();
    const hi = this.readU16();
    return (lo | (hi << 16)) >>> 0;
  }

  readF32(): number {
    const u = this.readU32();
    const buf = new ArrayBuffer(4);
    const view = new DataView(buf);
    view.setUint32(0, u, true);
    return view.getFloat32(0, true);
  }

  readString(): string {
    const len = this.readU16();
    const out = Buffer.alloc(len);
    for (let i = 0; i < len; i += 1) {
      out[i] = this.readU8();
    }
    return out.toString("utf8");
  }

  readCompressedU32(context: number): number {
    if (context > 0 && context < U3D_AC_MAX_RANGE) {
      if (context > U3D_AC_STATIC_FULL) {
        return (this.readSymbolStatic(context) - 1) >>> 0;
      }
      const sym = this.readSymbolDynamic(context);
      if (sym !== 0) {
        return (sym - 1) >>> 0;
      }
      const raw = this.readU32();
      this.getDynamicHistogram(context).addSymbol(raw + 1);
      return raw;
    }
    return this.readU32();
  }
}

export interface DecodedBaseMesh {
  meshName: string;
  chainIndex: number;
  faceCount: number;
  positionCount: number;
  normalCount: number;
  texCoordCount: number;
  positions: Vec3[];
  normals: Vec3[];
  texCoords: TexCoord4[];
  faces: Card3DFace[];
}

export interface U3DBlockSummary {
  blockType: number;
  offset: number;
  dataSize: number;
  metadataSize: number;
}

export interface U3DValidationReport {
  valid: boolean;
  errors: string[];
  majorVersion: number;
  minorVersion: number;
  profileIdentifier: number;
  declarationSize: number;
  fileSize: number;
  blocks: U3DBlockSummary[];
  modifierChainSubBlocks: number[];
  decodedBaseMesh?: DecodedBaseMesh;
  texturePngCount: number;
}

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function hasPngSignature(bytes: Uint8Array, offset: number): boolean {
  if (offset + PNG_MAGIC.length > bytes.length) return false;
  for (let i = 0; i < PNG_MAGIC.length; i += 1) {
    if (bytes[offset + i] !== PNG_MAGIC[i]) return false;
  }
  return true;
}

/**
 * Validates structural compliance, 4-byte block alignment, declared sizes,
 * embedded PNG texture headers, and full ECMA-363 Section 10 mesh round-trip decoding.
 */
export function validateU3DBuffer(u3d: Uint8Array): U3DValidationReport {
  const errors: string[] = [];
  const blocks: U3DBlockSummary[] = [];
  const modifierChainSubBlocks: number[] = [];

  if (u3d.length < 36) {
    return {
      valid: false,
      errors: ["U3D buffer shorter than minimum File Header size."],
      majorVersion: -1,
      minorVersion: -1,
      profileIdentifier: 0,
      declarationSize: 0,
      fileSize: 0,
      blocks,
      modifierChainSubBlocks,
      texturePngCount: 0,
    };
  }

  const view = new DataView(u3d.buffer, u3d.byteOffset, u3d.byteLength);
  const magic = view.getUint32(0, true);
  if (magic !== U3D_BLOCK.FILE_HEADER) {
    errors.push(`Expected File Header block type 0x00443355, got 0x${magic.toString(16)}`);
  }

  const majorVersion = view.getInt16(12, true);
  const minorVersion = view.getInt16(14, true);
  const profileIdentifier = view.getUint32(16, true);
  const declarationSize = view.getUint32(20, true);
  const fileSizeLow = view.getUint32(24, true);
  const fileSizeHigh = view.getUint32(28, true);
  const fileSize = fileSizeLow + fileSizeHigh * 0x100000000;

  if (fileSize !== u3d.length) {
    errors.push(`Header FileSize (${fileSize}) does not match byte length (${u3d.length}).`);
  }
  if (declarationSize > u3d.length) {
    errors.push(`DeclarationSize (${declarationSize}) exceeds buffer length (${u3d.length}).`);
  }

  let cursor = 0;
  let texturePngCount = 0;
  let decodedBaseMesh: DecodedBaseMesh | undefined;

  while (cursor + 12 <= u3d.length) {
    if (cursor % 4 !== 0) {
      errors.push(`Block at offset ${cursor} is not 4-byte aligned.`);
      break;
    }

    const blockType = view.getUint32(cursor, true);
    const dataSize = view.getUint32(cursor + 4, true);
    const metadataSize = view.getUint32(cursor + 8, true);
    const payloadStart = cursor + 12;
    const dataPaddedEnd = payloadStart + ((dataSize + 3) & ~3);
    const nextOffset = dataPaddedEnd + ((metadataSize + 3) & ~3);

    if (nextOffset > u3d.length) {
      errors.push(`Block 0x${blockType.toString(16)} at offset ${cursor} overruns buffer.`);
      break;
    }

    blocks.push({ blockType, offset: cursor, dataSize, metadataSize });
    const payload = u3d.subarray(payloadStart, payloadStart + dataSize);

    if (blockType === U3D_BLOCK.MODIFIER_CHAIN) {
      const pView = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
      const nameLen = pView.getUint16(0, true);
      const paddingNeeded = (4 - ((2 + nameLen) & 3)) & 3;
      const modCountOffset = 2 + nameLen + 4 + 4 + paddingNeeded;
      if (modCountOffset + 4 <= payload.length) {
        const modCount = pView.getUint32(modCountOffset, true);
        let subCursor = modCountOffset + 4;
        for (let m = 0; m < modCount && subCursor + 12 <= payload.length; m += 1) {
          if (subCursor % 4 !== 0) {
            errors.push(`Sub-block in ModifierChain at ${subCursor} not 4-byte aligned.`);
            break;
          }
          const subType = pView.getUint32(subCursor, true);
          const subDataSize = pView.getUint32(subCursor + 4, true);
          const subMetaSize = pView.getUint32(subCursor + 8, true);
          modifierChainSubBlocks.push(subType);
          subCursor =
            subCursor + 12 + ((subDataSize + 3) & ~3) + ((subMetaSize + 3) & ~3);
        }
      } else {
        errors.push(`ModifierChain at offset ${cursor} has truncated header.`);
      }
    } else if (blockType === U3D_BLOCK.CLOD_BASE_MESH_CONTINUATION) {
      const reader = new U3DBitStreamReader(payload);
      const meshName = reader.readString();
      const chainIndex = reader.readU32();
      const faceCount = reader.readU32();
      const positionCount = reader.readU32();
      const normalCount = reader.readU32();
      reader.readU32(); // diffuseColorCount
      reader.readU32(); // specularColorCount
      const texCoordCount = reader.readU32();

      const positions: Vec3[] = [];
      for (let i = 0; i < positionCount; i += 1) {
        positions.push({ x: reader.readF32(), y: reader.readF32(), z: reader.readF32() });
      }
      const normals: Vec3[] = [];
      for (let i = 0; i < normalCount; i += 1) {
        normals.push({ x: reader.readF32(), y: reader.readF32(), z: reader.readF32() });
      }
      const texCoords: TexCoord4[] = [];
      for (let i = 0; i < texCoordCount; i += 1) {
        texCoords.push({
          u: reader.readF32(),
          v: reader.readF32(),
          s: reader.readF32(),
          t: reader.readF32(),
        });
      }

      const faces: Card3DFace[] = [];
      for (let f = 0; f < faceCount; f += 1) {
        const shadingId = reader.readCompressedU32(U3D_AC_CONTEXT_BASE_SHADING_ID) as 0 | 1 | 2;
        const posTuple: [number, number, number] = [0, 0, 0];
        const normTuple: [number, number, number] = [0, 0, 0];
        const uvTuple: [number, number, number] = [0, 0, 0];

        for (let c = 0; c < 3; c += 1) {
          posTuple[c] = reader.readCompressedU32(U3D_AC_STATIC_FULL + positionCount);
          normTuple[c] = reader.readCompressedU32(U3D_AC_STATIC_FULL + normalCount);
          if (shadingId === 0 || shadingId === 1) {
            uvTuple[c] = reader.readCompressedU32(U3D_AC_STATIC_FULL + texCoordCount);
          }
        }
        faces.push({
          shadingId,
          positions: posTuple,
          normals: normTuple,
          texCoords: uvTuple,
        });
      }

      decodedBaseMesh = {
        meshName,
        chainIndex,
        faceCount,
        positionCount,
        normalCount,
        texCoordCount,
        positions,
        normals,
        texCoords,
        faces,
      };
    } else if (blockType === U3D_BLOCK.TEXTURE_CONTINUATION) {
      const tView = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
      const tNameLen = tView.getUint16(0, true);
      const imageOffset = 2 + tNameLen + 4;
      if (hasPngSignature(payload, imageOffset)) {
        texturePngCount += 1;
      } else {
        errors.push(`TextureContinuation at offset ${cursor} does not start with valid PNG header.`);
      }
    }

    cursor = nextOffset;
  }

  if (cursor !== u3d.length) {
    errors.push(`Unconsumed trailing bytes: parsed ${cursor} of ${u3d.length}.`);
  }

  const requiredTopBlocks = [
    U3D_BLOCK.FILE_HEADER,
    U3D_BLOCK.MODIFIER_CHAIN,
    U3D_BLOCK.MATERIAL_RESOURCE,
    U3D_BLOCK.LIT_TEXTURE_SHADER,
    U3D_BLOCK.CLOD_BASE_MESH_CONTINUATION,
    U3D_BLOCK.TEXTURE_CONTINUATION,
  ];
  for (const req of requiredTopBlocks) {
    if (!blocks.some((b) => b.blockType === req)) {
      errors.push(`Missing required U3D block type 0x${req.toString(16)}.`);
    }
  }

  const requiredSubBlocks = [
    U3D_BLOCK.MODEL_NODE,
    U3D_BLOCK.SHADING_MODIFIER,
    U3D_BLOCK.CLOD_MESH_DECLARATION,
    U3D_BLOCK.TEXTURE_DECLARATION,
  ];
  for (const req of requiredSubBlocks) {
    if (!modifierChainSubBlocks.includes(req)) {
      errors.push(`Missing required U3D sub-block 0x${req.toString(16)} inside ModifierChain.`);
    }
  }

  if (texturePngCount < 2) {
    errors.push(`Expected 2 PNG textures (Front & Back), found ${texturePngCount}.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    majorVersion,
    minorVersion,
    profileIdentifier,
    declarationSize,
    fileSize,
    blocks,
    modifierChainSubBlocks,
    decodedBaseMesh,
    texturePngCount,
  };
}
