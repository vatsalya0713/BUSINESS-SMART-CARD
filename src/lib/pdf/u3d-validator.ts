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
    let bitCount = READ_COUNT_LUT[((newLow >>> 12) ^ (newHigh >>> 12)) & 0xf]!;
    state = ((state & FAST_NOT_MASK[bitCount]!) << bitCount) >>> 0;
    state = (state | ((1 << bitCount) - 1)) >>> 0;

    const bitCount2 = READ_COUNT_LUT[((state >>> 12) ^ (state >>> 28)) & 0xf]!;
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
    if (value !== 0) {
      hist.addSymbol(value);
    }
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

class PayloadReader {
  private readonly view: DataView;
  private pos = 0;

  constructor(private readonly buf: Uint8Array) {
    this.view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  }

  get offset(): number {
    return this.pos;
  }

  get remaining(): number {
    return this.buf.length - this.pos;
  }

  private assertBytes(n: number): void {
    if (this.pos + n > this.buf.length) {
      throw new Error(`Unexpected end of block payload at offset ${this.pos} (needed ${n}, remaining ${this.remaining}).`);
    }
  }

  u8(): number {
    this.assertBytes(1);
    const v = this.view.getUint8(this.pos);
    this.pos += 1;
    return v;
  }

  u16(): number {
    this.assertBytes(2);
    const v = this.view.getUint16(this.pos, true);
    this.pos += 2;
    return v;
  }

  i16(): number {
    this.assertBytes(2);
    const v = this.view.getInt16(this.pos, true);
    this.pos += 2;
    return v;
  }

  u32(): number {
    this.assertBytes(4);
    const v = this.view.getUint32(this.pos, true);
    this.pos += 4;
    return v;
  }

  u64(): number {
    const lo = this.u32();
    const hi = this.u32();
    return lo + hi * 0x100000000;
  }

  f32(): number {
    this.assertBytes(4);
    const v = this.view.getFloat32(this.pos, true);
    this.pos += 4;
    return v;
  }

  str(): string {
    const len = this.u16();
    this.assertBytes(len);
    const out = Buffer.from(this.buf.subarray(this.pos, this.pos + len)).toString("utf8");
    this.pos += len;
    return out;
  }

  bytes(len: number): Uint8Array {
    this.assertBytes(len);
    const out = this.buf.slice(this.pos, this.pos + len);
    this.pos += len;
    return out;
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

export interface U3DParsedShader {
  name: string;
  materialName: string;
  textureName?: string;
  blendFunction?: number;
}

export interface U3DParsedTextureMeta {
  name: string;
  width: number;
  height: number;
  declaredBytes: number;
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
  parsedMetadata: {
    modelNodes: Array<{ nodeName: string; meshResourceName: string; visibility: number }>;
    shadingModifierLists: string[][];
    materials: Array<{ name: string; reflectivity: number; opacity: number }>;
    shaders: U3DParsedShader[];
    declaredTextures: U3DParsedTextureMeta[];
    decodedTextures: Map<string, Uint8Array>;
    zSpan: number;
    frontFaceCount: number;
    backFaceCount: number;
    edgeFaceCount: number;
  };
}

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function hasPngSignature(bytes: Uint8Array, offset: number): boolean {
  if (offset + PNG_MAGIC.length > bytes.length) return false;
  for (let i = 0; i < PNG_MAGIC.length; i += 1) {
    if (bytes[offset + i] !== PNG_MAGIC[i]) return false;
  }
  return true;
}

function readPngDimensions(png: Uint8Array): { width: number; height: number } | null {
  if (!hasPngSignature(png, 0) || png.length < 24) return null;
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return {
    width: view.getUint32(16, false),
    height: view.getUint32(20, false),
  };
}

/**
 * Validates structural compliance, 4-byte block alignment, declared sizes,
 * canonical ECMA-363 sub-block fields (including nested Shading Modifier lists),
 * cross-references, embedded PNG textures, 3D mesh depth/UV invariants, and
 * ECMA-363 Section 10 arithmetic mesh round-trip decoding.
 */
export function validateU3DBuffer(u3d: Uint8Array): U3DValidationReport {
  const errors: string[] = [];
  const blocks: U3DBlockSummary[] = [];
  const modifierChainSubBlocks: number[] = [];

  const modelNodes: Array<{ nodeName: string; meshResourceName: string; visibility: number }> = [];
  const shadingModifierLists: string[][] = [];
  const materials: Array<{ name: string; reflectivity: number; opacity: number }> = [];
  const shaders: U3DParsedShader[] = [];
  const declaredTextures: U3DParsedTextureMeta[] = [];
  const decodedTextures = new Map<string, Uint8Array>();
  const meshDeclarations = new Map<string, { faceCount: number; positionCount: number; shadingCount: number }>();

  let majorVersion = -1;
  let minorVersion = -1;
  let profileIdentifier = 0;
  let declarationSize = 0;
  let fileSize = 0;
  let characterEncoding = 0;
  let firstContinuationOffset: number | null = null;
  let texturePngCount = 0;
  let decodedBaseMesh: DecodedBaseMesh | undefined;

  if (u3d.length < 36) {
    return {
      valid: false,
      errors: ["U3D buffer shorter than minimum File Header size."],
      majorVersion,
      minorVersion,
      profileIdentifier,
      declarationSize,
      fileSize,
      blocks,
      modifierChainSubBlocks,
      texturePngCount,
      parsedMetadata: {
        modelNodes,
        shadingModifierLists,
        materials,
        shaders,
        declaredTextures,
        decodedTextures,
        zSpan: 0,
        frontFaceCount: 0,
        backFaceCount: 0,
        edgeFaceCount: 0,
      },
    };
  }

  const view = new DataView(u3d.buffer, u3d.byteOffset, u3d.byteLength);
  let cursor = 0;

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

    if (
      firstContinuationOffset === null &&
      (blockType === U3D_BLOCK.PRIORITY_UPDATE ||
        blockType === U3D_BLOCK.CLOD_BASE_MESH_CONTINUATION ||
        blockType === U3D_BLOCK.TEXTURE_CONTINUATION)
    ) {
      firstContinuationOffset = cursor;
    }

    try {
      if (blockType === U3D_BLOCK.FILE_HEADER) {
        if (cursor !== 0) errors.push(`File Header must be at offset 0, found ${cursor}.`);
        const r = new PayloadReader(payload);
        majorVersion = r.i16();
        minorVersion = r.i16();
        profileIdentifier = r.u32();
        declarationSize = r.u32();
        fileSize = r.u64();
        characterEncoding = r.u32();
        if (majorVersion !== 0 || minorVersion !== 0) {
          errors.push(`Unsupported U3D version ${majorVersion}.${minorVersion}.`);
        }
        if (characterEncoding !== 106) {
          errors.push(`Expected UTF-8 character encoding (106), got ${characterEncoding}.`);
        }
        if (fileSize !== u3d.length) {
          errors.push(`Header FileSize (${fileSize}) does not match byte length (${u3d.length}).`);
        }
        if (declarationSize > u3d.length) {
          errors.push(`DeclarationSize (${declarationSize}) exceeds buffer length (${u3d.length}).`);
        }
        if (r.remaining !== 0) {
          errors.push(`FileHeader has ${r.remaining} unconsumed bytes.`);
        }
      } else if (blockType === U3D_BLOCK.PRIORITY_UPDATE) {
        const r = new PayloadReader(payload);
        r.u32();
        if (r.remaining !== 0) {
          errors.push(`PriorityUpdate at ${cursor} has ${r.remaining} unconsumed bytes.`);
        }
      } else if (blockType === U3D_BLOCK.MODIFIER_CHAIN) {
        const r = new PayloadReader(payload);
        const chainName = r.str();
        r.u32(); // chainType
        const attributes = r.u32();
        if (attributes & 0x00000001) {
          r.f32();
          r.f32();
          r.f32();
          const radius = r.f32();
          if (!(radius > 0)) {
            errors.push(`ModifierChain "${chainName}" bounding sphere radius must be > 0.`);
          }
        }
        const paddingNeeded = (4 - ((2 + Buffer.byteLength(chainName, "utf8")) & 3)) & 3;
        r.bytes(paddingNeeded);
        const modCount = r.u32();

        for (let m = 0; m < modCount; m += 1) {
          if (r.offset % 4 !== 0) {
            errors.push(`ModifierChain "${chainName}" sub-block #${m} at payload offset ${r.offset} is not 4-byte aligned.`);
            break;
          }
          const subType = r.u32();
          const subDataSize = r.u32();
          const subMetaSize = r.u32();
          modifierChainSubBlocks.push(subType);

          const subPayload = r.bytes(subDataSize);
          const padBytes = ((subDataSize + 3) & ~3) - subDataSize;
          if (padBytes > 0) r.bytes(padBytes);
          const paddedMeta = (subMetaSize + 3) & ~3;
          if (paddedMeta > 0) r.bytes(paddedMeta);

          const sr = new PayloadReader(subPayload);
          if (subType === U3D_BLOCK.MODEL_NODE) {
            const nodeName = sr.str();
            const parentCount = sr.u32();
            for (let p = 0; p < parentCount; p += 1) {
              sr.str(); // parentName
              for (let matIdx = 0; matIdx < 16; matIdx += 1) sr.f32();
            }
            const meshResourceName = sr.str();
            const visibility = sr.u32();
            modelNodes.push({ nodeName, meshResourceName, visibility });
            if (sr.remaining !== 0) {
              errors.push(`ModelNode "${nodeName}" has ${sr.remaining} unconsumed bytes.`);
            }
          } else if (subType === U3D_BLOCK.SHADING_MODIFIER) {
            const modName = sr.str();
            sr.u32(); // chainIndex
            sr.u32(); // shadingAttributes
            const shaderListCount = sr.u32();
            for (let l = 0; l < shaderListCount; l += 1) {
              const shaderCount = sr.u32();
              const list: string[] = [];
              for (let s = 0; s < shaderCount; s += 1) {
                list.push(sr.str());
              }
              shadingModifierLists.push(list);
            }
            if (sr.remaining !== 0) {
              errors.push(`ShadingModifier "${modName}" has ${sr.remaining} unconsumed bytes.`);
            }
          } else if (subType === U3D_BLOCK.CLOD_MESH_DECLARATION) {
            const meshName = sr.str();
            sr.u32(); // chainIndex
            sr.u32(); // meshAttributes
            const faceCount = sr.u32();
            const positionCount = sr.u32();
            sr.u32(); // normalCount
            sr.u32(); // diffuseColorCount
            sr.u32(); // specularColorCount
            sr.u32(); // texCoordCount
            const shadingCount = sr.u32();
            for (let s = 0; s < shadingCount; s += 1) {
              sr.u32(); // shadingAttributes
              const texLayerCount = sr.u32();
              for (let t = 0; t < texLayerCount; t += 1) sr.u32(); // texCoordDimensions
              sr.u32(); // originalShadingId
            }
            sr.u32(); // minResolution
            sr.u32(); // finalMaxResolution
            sr.u32(); // posQuality
            sr.u32(); // normQuality
            sr.u32(); // texQuality
            sr.f32(); // posInvQuant
            sr.f32(); // normInvQuant
            sr.f32(); // texInvQuant
            sr.f32(); // diffInvQuant
            sr.f32(); // specInvQuant
            sr.f32(); // normalCrease
            sr.f32(); // normalUpdate
            sr.f32(); // normalTolerance
            const boneCount = sr.u32();
            if (boneCount !== 0) {
              errors.push(`Unexpected skeleton boneCount ${boneCount} in "${meshName}".`);
            }
            meshDeclarations.set(meshName, { faceCount, positionCount, shadingCount });
            if (sr.remaining !== 0) {
              errors.push(`CLODMeshDeclaration "${meshName}" has ${sr.remaining} unconsumed bytes.`);
            }
          } else if (subType === U3D_BLOCK.TEXTURE_DECLARATION) {
            const texName = sr.str();
            const height = sr.u32();
            const width = sr.u32();
            sr.u8(); // imageType
            const contCount = sr.u32();
            for (let c = 0; c < contCount; c += 1) {
              const compressionType = sr.u8();
              sr.u8(); // imageChannels
              sr.u16(); // attributes
              const declaredBytes = sr.u32();
              if (compressionType !== 0x02) {
                errors.push(`Expected PNG compression (0x02) for "${texName}", got 0x${compressionType.toString(16)}.`);
              }
              if (c === 0) {
                declaredTextures.push({ name: texName, width, height, declaredBytes });
              }
            }
            if (sr.remaining !== 0) {
              errors.push(`TextureDeclaration "${texName}" has ${sr.remaining} unconsumed bytes.`);
            }
          }
        }
        if (r.remaining !== 0) {
          errors.push(`ModifierChain "${chainName}" has ${r.remaining} unconsumed trailing bytes.`);
        }
      } else if (blockType === U3D_BLOCK.MATERIAL_RESOURCE) {
        const r = new PayloadReader(payload);
        const name = r.str();
        r.u32(); // attributes
        for (let i = 0; i < 12; i += 1) r.f32(); // ambient, diffuse, specular, emissive RGB
        const reflectivity = r.f32();
        const opacity = r.f32();
        materials.push({ name, reflectivity, opacity });
        if (r.remaining !== 0) {
          errors.push(`MaterialResource "${name}" has ${r.remaining} unconsumed bytes.`);
        }
      } else if (blockType === U3D_BLOCK.LIT_TEXTURE_SHADER) {
        const r = new PayloadReader(payload);
        const name = r.str();
        r.u32(); // lighting enabled
        r.f32(); // alpha test reference
        r.u32(); // alpha test function
        r.u32(); // color buffer blend function
        r.u32(); // render pass flags
        const shaderChannels = r.u32();
        r.u32(); // alpha texture channels
        const materialName = r.str();

        let textureName: string | undefined;
        let blendFunction: number | undefined;
        for (let bit = 0; bit < 8; bit += 1) {
          if ((shaderChannels & (1 << bit)) !== 0) {
            const tName = r.str();
            if (textureName === undefined) textureName = tName;
            r.f32(); // texture intensity
            const bf = r.u8();
            if (blendFunction === undefined) blendFunction = bf;
            r.u8(); // blend source
            r.f32(); // blend constant
            r.u8(); // texture mode
            for (let m = 0; m < 16; m += 1) r.f32(); // texture transform matrix
            for (let m = 0; m < 16; m += 1) r.f32(); // texture wrap matrix
            r.u8(); // texture repeat
          }
        }
        shaders.push({ name, materialName, textureName, blendFunction });
        if (r.remaining !== 0) {
          errors.push(`LitTextureShader "${name}" has ${r.remaining} unconsumed bytes.`);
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
        const r = new PayloadReader(payload);
        const texName = r.str();
        const contIdx = r.u32();
        if (contIdx !== 0) {
          errors.push(`Expected TextureContinuation index 0 for "${texName}", got ${contIdx}.`);
        }
        const pngBytes = r.bytes(r.remaining);
        if (hasPngSignature(pngBytes, 0)) {
          texturePngCount += 1;
          decodedTextures.set(texName, pngBytes);
          const decl = declaredTextures.find((t) => t.name === texName);
          if (!decl) {
            errors.push(`TextureContinuation "${texName}" has no matching TextureDeclaration.`);
          } else {
            if (decl.declaredBytes !== pngBytes.length) {
              errors.push(`Texture "${texName}" byte count mismatch: declared ${decl.declaredBytes}, actual ${pngBytes.length}.`);
            }
            const dims = readPngDimensions(pngBytes);
            if (!dims || dims.width !== decl.width || dims.height !== decl.height) {
              errors.push(
                `Texture "${texName}" PNG dimensions mismatch: declared ${decl.width}x${decl.height}, actual ${dims?.width ?? 0}x${dims?.height ?? 0}.`,
              );
            }
          }
        } else {
          errors.push(`TextureContinuation "${texName}" at offset ${cursor} does not start with valid PNG header.`);
        }
      }
    } catch (err) {
      errors.push(
        `Block 0x${blockType.toString(16)} parse failure at offset ${cursor}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    cursor = nextOffset;
  }

  if (cursor !== u3d.length) {
    errors.push(`Unconsumed trailing bytes: parsed ${cursor} of ${u3d.length}.`);
  }

  if (firstContinuationOffset !== null && declarationSize !== firstContinuationOffset) {
    errors.push(
      `Header DeclarationSize (${declarationSize}) does not match first continuation offset (${firstContinuationOffset}).`,
    );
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

  // Cross-reference validation (Nodes -> Meshes, ShadingModifier -> Shaders -> Materials/Textures)
  for (const node of modelNodes) {
    if (!meshDeclarations.has(node.meshResourceName)) {
      errors.push(`ModelNode "${node.nodeName}" references missing mesh "${node.meshResourceName}".`);
    }
  }
  const matNames = new Set(materials.map((m) => m.name));
  const texNames = new Set(declaredTextures.map((t) => t.name));
  const shaderNames = new Set(shaders.map((s) => s.name));
  for (const sh of shaders) {
    if (!matNames.has(sh.materialName)) {
      errors.push(`Shader "${sh.name}" references missing material "${sh.materialName}".`);
    }
    if (sh.textureName && !texNames.has(sh.textureName)) {
      errors.push(`Shader "${sh.name}" references missing texture "${sh.textureName}".`);
    }
  }
  for (const list of shadingModifierLists) {
    for (const sName of list) {
      if (!shaderNames.has(sName)) {
        errors.push(`ShadingModifier references missing shader "${sName}".`);
      }
    }
  }

  let zSpan = 0;
  let frontFaceCount = 0;
  let backFaceCount = 0;
  let edgeFaceCount = 0;

  if (decodedBaseMesh) {
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of decodedBaseMesh.positions) {
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    zSpan = Number.isFinite(minZ) && Number.isFinite(maxZ) ? maxZ - minZ : 0;
    if (zSpan < 1.5) {
      errors.push(`Decoded U3D mesh Z thickness (${zSpan.toFixed(3)}) is too flat; expected >= 1.5 mm.`);
    }

    for (const face of decodedBaseMesh.faces) {
      if (face.shadingId === 0) frontFaceCount += 1;
      else if (face.shadingId === 1) backFaceCount += 1;
      else if (face.shadingId === 2) edgeFaceCount += 1;
      else errors.push(`Invalid face shadingId ${face.shadingId}.`);

      for (let c = 0; c < 3; c += 1) {
        const pIdx = face.positions[c]!;
        const nIdx = face.normals[c]!;
        if (pIdx < 0 || pIdx >= decodedBaseMesh.positionCount) {
          errors.push(`Face position index ${pIdx} out of bounds.`);
          break;
        }
        if (nIdx < 0 || nIdx >= decodedBaseMesh.normalCount) {
          errors.push(`Face normal index ${nIdx} out of bounds.`);
          break;
        }
        if (face.shadingId === 0 || face.shadingId === 1) {
          const uvIdx = face.texCoords[c]!;
          if (uvIdx < 0 || uvIdx >= decodedBaseMesh.texCoordCount) {
            errors.push(`Face texCoord index ${uvIdx} out of bounds.`);
            break;
          }
        }
      }
    }

    if (frontFaceCount === 0 || backFaceCount === 0 || edgeFaceCount === 0) {
      errors.push(`Incomplete geometry shading groups: front=${frontFaceCount}, back=${backFaceCount}, edge=${edgeFaceCount}.`);
    }

    // Verify back-face U mirroring: vertex at positive X should have U < 0.5
    const backSampleFace = decodedBaseMesh.faces.find((f) => f.shadingId === 1);
    if (backSampleFace) {
      const idx = backSampleFace.positions[1]!;
      const uvIdx = backSampleFace.texCoords[1]!;
      const pos = decodedBaseMesh.positions[idx]!;
      const uv = decodedBaseMesh.texCoords[uvIdx]!;
      if (pos.x > 1 && uv.u >= 0.5) {
        errors.push(`Back-face UV mirroring invalid at x=${pos.x.toFixed(2)}, u=${uv.u.toFixed(3)}.`);
      }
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
    parsedMetadata: {
      modelNodes,
      shadingModifierLists,
      materials,
      shaders,
      declaredTextures,
      decodedTextures,
      zSpan,
      frontFaceCount,
      backFaceCount,
      edgeFaceCount,
    },
  };
}
