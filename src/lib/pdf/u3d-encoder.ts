import type { BusinessCard3DGeometry } from "./card-3d-geometry";
import type { Card3DMaterialProfile, U3DMaterialSpec } from "./card-3d-textures";

// ECMA-363 Block Type Constants (4-byte U32)
export const U3D_BLOCK = {
  FILE_HEADER: 0x00443355,
  PRIORITY_UPDATE: 0x000000ff,
  MODIFIER_CHAIN: 0xffffff14,
  MODEL_NODE: 0xffffff22,
  CLOD_MESH_DECLARATION: 0xffffff31,
  CLOD_BASE_MESH_CONTINUATION: 0xffffff3b,
  SHADING_MODIFIER: 0xffffff45,
  LIT_TEXTURE_SHADER: 0xffffff53,
  MATERIAL_RESOURCE: 0xffffff54,
  TEXTURE_DECLARATION: 0xffffff55,
  TEXTURE_CONTINUATION: 0xffffff5c,
} as const;

// ECMA-363 Arithmetic Coding Context Constants
export const U3D_AC_CONTEXT_8 = 0;
export const U3D_AC_CONTEXT_BASE_SHADING_ID = 1;
export const U3D_AC_STATIC_FULL = 0x00004000;
export const U3D_AC_MAX_RANGE = 0x00007fff;
const U3D_AC_HALF = 0x00008000;
const U3D_AC_QUARTER = 0x00004000;
const U3D_AC_ELEPHANT = 0x00001fff;

const SWAP8_NIBBLE = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15] as const;

export function swapBits8(byte: number): number {
  const b = byte & 0xff;
  return (SWAP8_NIBBLE[b & 0x0f]! << 4) | SWAP8_NIBBLE[(b >>> 4) & 0x0f]!;
}

/**
 * Dynamic cumulative frequency table matching Intel ECMA-363 `IFXHistogramDynamic`.
 */
export class U3DDynamicHistogram {
  private counts: Uint16Array;
  private cum4: Uint16Array;
  private numSymbols: number;
  private readonly elephant: number;

  constructor(elephant = U3D_AC_ELEPHANT) {
    this.elephant = elephant;
    this.numSymbols = 128;
    this.counts = new Uint16Array(this.numSymbols);
    this.cum4 = new Uint16Array((this.numSymbols >> 2) + 2);
    this.counts[0] = 1;
    this.cum4[0] = 1;
  }

  getSymbolFreq(symbol: number): number {
    return symbol < this.numSymbols ? (this.counts[symbol] ?? 0) : 0;
  }

  getTotalSymbolFreq(): number {
    return this.cum4[0] ?? 1;
  }

  getCumSymbolFreq(symbol: number): number {
    if (symbol > this.numSymbols) {
      return this.getTotalSymbolFreq();
    }
    const blockIdx = symbol >> 2;
    let cum = (this.cum4[0] ?? 1) - (this.cum4[blockIdx] ?? 0);
    const base = symbol & ~3;
    for (let i = base; i < symbol; i += 1) {
      cum += this.counts[i] ?? 0;
    }
    return cum;
  }

  getSymbolFromFreq(cumFreq: number): number {
    const total = this.getTotalSymbolFreq();
    if (cumFreq >= total) return 0;

    let sym = 0;
    let running = 0;
    for (let i = 0; i < this.numSymbols; i += 1) {
      const f = this.counts[i] ?? 0;
      if (f > 0 && running + f > cumFreq) {
        sym = i;
        break;
      }
      running += f;
    }
    return sym;
  }

  addSymbol(symbol: number): void {
    if (symbol > 0x0000ffff) return;

    if ((this.cum4[0] ?? 0) >= this.elephant) {
      this.cum4.fill(0);
      for (let i = this.numSymbols; i > 0; i -= 1) {
        const s = (this.counts[i - 1]! >> 1) & 0xffff;
        this.counts[i - 1] = s;
        this.cum4[(i - 1) >> 2] += s;
      }
      const blocks = this.numSymbols >> 2;
      for (let i = blocks; i > 0; i -= 1) {
        this.cum4[i - 1] += this.cum4[i]!;
      }
      // Always retain escape symbol 0 when halving
      if (this.counts[0] === 0) {
        this.counts[0] = 1;
        this.cum4[0] = (this.cum4[0]! + 1) & 0xffff;
      }
    }

    if (symbol >= this.numSymbols) {
      const nextSize = ((symbol + 104) & ~3) >>> 0;
      const nextCounts = new Uint16Array(nextSize);
      nextCounts.set(this.counts);
      const nextCum4 = new Uint16Array((nextSize >> 2) + 2);
      nextCum4.set(this.cum4.subarray(0, (this.numSymbols >> 2) + 1));
      this.counts = nextCounts;
      this.cum4 = nextCum4;
      this.numSymbols = nextSize;
    }

    this.counts[symbol] = (this.counts[symbol]! + 1) & 0xffff;
    const endBlock = (symbol >> 2) + 1;
    for (let b = 0; b < endBlock; b += 1) {
      this.cum4[b] = (this.cum4[b]! + 1) & 0xffff;
    }
  }
}

/**
 * ECMA-363 Section 10 compressed bitstream writer matching `CIFXBitStreamX` bit-for-bit.
 */
export class U3DBitStreamWriter {
  private words: Uint32Array = new Uint32Array(256);
  private wordPos = 0;
  private bitOffset = 0;
  private high = 0x0000ffff;
  private low = 0x00000000;
  private underflow = 0;
  private compressed = false;
  private readonly histograms = new Map<number, U3DDynamicHistogram>();

  private ensureWords(neededIndex: number): void {
    if (neededIndex < this.words.length) return;
    const next = new Uint32Array(Math.max(this.words.length * 2, neededIndex + 128));
    next.set(this.words);
    this.words = next;
  }

  private getDynamicHistogram(context: number): U3DDynamicHistogram {
    let hist = this.histograms.get(context);
    if (!hist) {
      hist = new U3DDynamicHistogram();
      this.histograms.set(context, hist);
    }
    return hist;
  }

  private writeBit(bitValue: number): void {
    this.ensureWords(this.wordPos);
    const bit = bitValue & 1;
    const mask = (1 << this.bitOffset) >>> 0;
    this.words[this.wordPos] = ((this.words[this.wordPos]! & ~mask) | ((bit << this.bitOffset) >>> 0)) >>> 0;
    this.bitOffset += 1;
    if (this.bitOffset >= 32) {
      this.bitOffset -= 32;
      this.wordPos += 1;
    }
  }

  private writeSymbolContext8(symbol: number): void {
    if (this.high === 0x0000ffff && this.low === 0 && this.underflow === 0) {
      const bits = swapBits8(symbol);
      this.ensureWords(this.wordPos + 1);
      this.words[this.wordPos] = (this.words[this.wordPos]! | ((bits << this.bitOffset) >>> 0)) >>> 0;
      this.bitOffset += 8;
      if (this.bitOffset >= 32) {
        this.bitOffset -= 32;
        this.wordPos += 1;
        if (this.bitOffset > 0) {
          this.words[this.wordPos] = (bits >>> (8 - this.bitOffset)) >>> 0;
        }
      }
    } else {
      this.writeSymbolStatic(U3D_AC_STATIC_FULL + 256, symbol + 1);
    }
  }

  private shiftOutBits(): void {
    let bit = (this.low >>> 15) & 1;
    while ((this.high & U3D_AC_HALF) === (this.low & U3D_AC_HALF)) {
      this.high = (((this.high & ~U3D_AC_HALF) << 1) | 1) & 0xffff;
      this.writeBit(bit);
      while (this.underflow > 0) {
        this.underflow -= 1;
        this.writeBit((~bit) & 1);
      }
      this.low = ((this.low & ~U3D_AC_HALF) << 1) & 0xffff;
      bit = (this.low >>> 15) & 1;
    }

    while ((this.high & U3D_AC_QUARTER) === 0 && (this.low & U3D_AC_QUARTER) === U3D_AC_QUARTER) {
      this.high = (((((this.high & ~U3D_AC_HALF) << 1) | U3D_AC_HALF) | 1) & 0xffff) >>> 0;
      this.low = ((this.low << 1) & ~U3D_AC_HALF & 0xffff) >>> 0;
      this.underflow += 1;
    }
  }

  private writeSymbolStatic(context: number, value: number): void {
    const numSymbols = context - U3D_AC_STATIC_FULL;
    const totalCumFreq = numSymbols;
    const val = value > numSymbols ? 0 : value;
    const cumFreq = val === 0 ? 0 : val - 1;
    const range = this.high + 1 - this.low;

    this.high = (this.low - 1 + Math.floor((range * (cumFreq + 1)) / totalCumFreq)) & 0xffff;
    this.low = (this.low + Math.floor((range * cumFreq) / totalCumFreq)) & 0xffff;
    this.shiftOutBits();
  }

  private writeSymbolDynamic(context: number, value: number): boolean {
    const hist = this.getDynamicHistogram(context);
    const totalCumFreq = hist.getTotalSymbolFreq();
    let sym = value;
    let freq = hist.getSymbolFreq(sym);
    if (freq === 0) {
      sym = 0;
      freq = hist.getSymbolFreq(0);
    }
    const escaped = sym === 0;
    const cumFreq = hist.getCumSymbolFreq(sym);
    const range = this.high + 1 - this.low;

    this.high = (this.low - 1 + Math.floor((range * (cumFreq + freq)) / totalCumFreq)) & 0xffff;
    this.low = (this.low + Math.floor((range * cumFreq) / totalCumFreq)) & 0xffff;
    if (!escaped) {
      hist.addSymbol(sym);
    }
    this.shiftOutBits();
    return escaped;
  }

  writeU8(value: number): void {
    const swapped = swapBits8(value);
    this.writeSymbolContext8(swapped);
  }

  writeU16(value: number): void {
    this.writeU8(value & 0xff);
    this.writeU8((value >>> 8) & 0xff);
  }

  writeU32(value: number): void {
    const u = value >>> 0;
    this.writeU16(u & 0xffff);
    this.writeU16((u >>> 16) & 0xffff);
  }

  writeF32(value: number): void {
    const buf = new ArrayBuffer(4);
    new DataView(buf).setFloat32(0, value, true);
    this.writeU32(new DataView(buf).getUint32(0, true));
  }

  writeString(value: string): void {
    const utf8 = Buffer.from(value, "utf8");
    this.writeU16(utf8.length);
    for (let i = 0; i < utf8.length; i += 1) {
      this.writeU8(utf8[i]!);
    }
  }

  writeCompressedU32(context: number, value: number): void {
    const v = value >>> 0;
    this.compressed = true;
    if (context > 0 && context < U3D_AC_MAX_RANGE) {
      if (context > U3D_AC_STATIC_FULL) {
        this.writeSymbolStatic(context, v + 1);
      } else {
        const escaped = this.writeSymbolDynamic(context, v + 1);
        if (escaped) {
          this.writeU32(v);
          this.getDynamicHistogram(context).addSymbol(v + 1);
        }
      }
    } else {
      this.writeU32(v);
    }
  }

  finish(): Uint8Array {
    if (this.compressed) {
      this.writeU32(0);
      this.compressed = false;
    }
    const bitCount = (this.wordPos << 5) + this.bitOffset;
    const alignedBits = (bitCount + 7) & ~7;
    const byteLength = alignedBits >>> 3;
    const out = new Uint8Array(byteLength);
    const view = new DataView(out.buffer);
    const fullWords = Math.floor(byteLength / 4);
    for (let i = 0; i < fullWords; i += 1) {
      view.setUint32(i * 4, this.words[i] ?? 0, true);
    }
    const rem = byteLength % 4;
    if (rem > 0) {
      const lastWord = this.words[fullWords] ?? 0;
      for (let b = 0; b < rem; b += 1) {
        out[fullWords * 4 + b] = (lastWord >>> (b * 8)) & 0xff;
      }
    }
    return out;
  }
}

/**
 * Simple little-endian byte writer for uncompressed ECMA-363 Declaration and Texture blocks.
 */
class RawWriter {
  private buf: Uint8Array = new Uint8Array(512);
  private view = new DataView(this.buf.buffer);
  private offset = 0;

  private ensure(extra: number): void {
    if (this.offset + extra <= this.buf.length) return;
    const next = new Uint8Array(Math.max(this.buf.length * 2, this.offset + extra + 256));
    next.set(this.buf.subarray(0, this.offset));
    this.buf = next;
    this.view = new DataView(this.buf.buffer);
  }

  get length(): number {
    return this.offset;
  }

  u8(v: number): void {
    this.ensure(1);
    this.view.setUint8(this.offset, v & 0xff);
    this.offset += 1;
  }

  u16(v: number): void {
    this.ensure(2);
    this.view.setUint16(this.offset, v & 0xffff, true);
    this.offset += 2;
  }

  i16(v: number): void {
    this.ensure(2);
    this.view.setInt16(this.offset, v, true);
    this.offset += 2;
  }

  u32(v: number): void {
    this.ensure(4);
    this.view.setUint32(this.offset, v >>> 0, true);
    this.offset += 4;
  }

  u64(v: number): void {
    this.ensure(8);
    this.view.setUint32(this.offset, v >>> 0, true);
    this.view.setUint32(this.offset + 4, Math.floor(v / 0x100000000) >>> 0, true);
    this.offset += 8;
  }

  f32(v: number): void {
    this.ensure(4);
    this.view.setFloat32(this.offset, v, true);
    this.offset += 4;
  }

  f64(v: number): void {
    this.ensure(8);
    this.view.setFloat64(this.offset, v, true);
    this.offset += 8;
  }

  str(s: string): void {
    const bytes = Buffer.from(s, "utf8");
    this.u16(bytes.length);
    this.bytes(bytes);
  }

  bytes(data: Uint8Array): void {
    this.ensure(data.length);
    this.buf.set(data, this.offset);
    this.offset += data.length;
  }

  pad4(): void {
    while (this.offset % 4 !== 0) {
      this.u8(0);
    }
  }

  toUint8Array(): Uint8Array {
    return this.buf.slice(0, this.offset);
  }
}

function wrapBlock(blockType: number, payload: Uint8Array): Uint8Array {
  const w = new RawWriter();
  w.u32(blockType);
  w.u32(payload.length);
  w.u32(0); // metadataSize
  w.bytes(payload);
  w.pad4();
  return w.toUint8Array();
}

function buildPriorityUpdateBlock(priority = 256): Uint8Array {
  const w = new RawWriter();
  w.u32(priority >>> 0);
  return wrapBlock(U3D_BLOCK.PRIORITY_UPDATE, w.toUint8Array());
}

function buildModifierChainBlock(
  name: string,
  chainType: 0 | 1 | 2,
  modifierBlocks: Uint8Array[],
  boundingSphere?: { x: number; y: number; z: number; radius: number },
): Uint8Array {
  const w = new RawWriter();
  w.str(name);
  w.u32(chainType);
  if (boundingSphere) {
    w.u32(0x00000001); // Bounding Sphere Present
    w.f32(boundingSphere.x);
    w.f32(boundingSphere.y);
    w.f32(boundingSphere.z);
    w.f32(boundingSphere.radius);
  } else {
    w.u32(0); // attributes
  }
  const paddingNeeded = (4 - ((2 + Buffer.byteLength(name, "utf8")) & 3)) & 3;
  for (let i = 0; i < paddingNeeded; i += 1) {
    w.u8(0);
  }
  w.u32(modifierBlocks.length);
  for (const modBlock of modifierBlocks) {
    w.bytes(modBlock);
  }
  return wrapBlock(U3D_BLOCK.MODIFIER_CHAIN, w.toUint8Array());
}

function buildModelNodeBlock(
  nodeName: string,
  resourceName: string,
): Uint8Array {
  const w = new RawWriter();
  w.str(nodeName);
  // 1 parent attached to world ("") with column-major identity 4x4 matrix
  w.u32(1);
  w.str("");
  const identity = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ];
  for (const v of identity) w.f32(v);
  w.str(resourceName);
  w.u32(3); // Model Visibility: 3 = Front & Back visible
  return wrapBlock(U3D_BLOCK.MODEL_NODE, w.toUint8Array());
}

function buildShadingModifierBlock(
  chainName: string,
  chainIndex: number,
  shaderNames: string[],
): Uint8Array {
  const w = new RawWriter();
  w.str(chainName);
  w.u32(chainIndex);
  w.u32(0x00000001); // Shading Attributes: Mesh
  w.u32(shaderNames.length); // Shader List Count (ECMA-363 9.7.5.4)
  for (const shaderName of shaderNames) {
    w.u32(1); // Shader Count for list i (ECMA-363 9.7.5.5)
    w.str(shaderName); // Shader Name[0] (ECMA-363 9.7.5.6)
  }
  return wrapBlock(U3D_BLOCK.SHADING_MODIFIER, w.toUint8Array());
}

function buildClodMeshDeclarationBlock(
  meshName: string,
  geometry: BusinessCard3DGeometry,
): Uint8Array {
  const w = new RawWriter();
  w.str(meshName);
  w.u32(0); // Chain Index = 0
  // Max Mesh Description
  w.u32(0x00000000); // Mesh Attributes: Default (include normals)
  w.u32(geometry.stats.faceCount);
  w.u32(geometry.stats.positionCount);
  w.u32(geometry.stats.normalCount);
  w.u32(0); // Diffuse Color Count
  w.u32(0); // Specular Color Count
  w.u32(geometry.stats.texCoordCount);
  w.u32(3); // Shading Count (0 = Front, 1 = Back, 2 = Edge)

  // Shading 0: Front (1 texture layer, 2D UVs)
  w.u32(0); // no per-vertex colors
  w.u32(1); // 1 texture layer
  w.u32(2); // 2D UV coords
  w.u32(0); // Original Shading ID

  // Shading 1: Back (1 texture layer, 2D UVs)
  w.u32(0);
  w.u32(1);
  w.u32(2);
  w.u32(1);

  // Shading 2: Beveled Edges & Side Walls (solid metallic material, 0 texture layers)
  w.u32(0);
  w.u32(0);
  w.u32(2);

  // CLOD Description (static mesh: MinResolution == FinalMaxResolution)
  w.u32(geometry.stats.positionCount);
  w.u32(geometry.stats.positionCount);

  // Resource Description: Quality Factors + Inverse Quant + Normal Params
  w.u32(1000); // Position Quality
  w.u32(1000); // Normal Quality
  w.u32(1000); // TexCoord Quality
  w.f32(1.0); // Position Inverse Quant
  w.f32(1.0); // Normal Inverse Quant
  w.f32(1.0); // TexCoord Inverse Quant
  w.f32(1.0); // Diffuse Color Inverse Quant
  w.f32(1.0); // Specular Color Inverse Quant
  w.f32(0.0); // Normal Crease
  w.f32(0.0); // Normal Update
  w.f32(0.0); // Normal Tolerance

  // Bone Count
  w.u32(0);

  return wrapBlock(U3D_BLOCK.CLOD_MESH_DECLARATION, w.toUint8Array());
}

function buildMaterialResourceBlock(name: string, mat: U3DMaterialSpec): Uint8Array {
  const w = new RawWriter();
  w.str(name);
  w.u32(0x0000003f); // Ambient | Diffuse | Specular | Emissive | Reflectivity | Opacity
  w.f32(mat.ambient.r);
  w.f32(mat.ambient.g);
  w.f32(mat.ambient.b);
  w.f32(mat.diffuse.r);
  w.f32(mat.diffuse.g);
  w.f32(mat.diffuse.b);
  w.f32(mat.specular.r);
  w.f32(mat.specular.g);
  w.f32(mat.specular.b);
  w.f32(mat.emissive.r);
  w.f32(mat.emissive.g);
  w.f32(mat.emissive.b);
  w.f32(mat.reflectivity);
  w.f32(mat.opacity);
  return wrapBlock(U3D_BLOCK.MATERIAL_RESOURCE, w.toUint8Array());
}

function buildTextureDeclarationChainBlock(
  textureName: string,
  width: number,
  height: number,
  pngByteLength: number,
): Uint8Array {
  const w = new RawWriter();
  w.str(textureName);
  w.u32(height);
  w.u32(width);
  w.u8(0x0f); // Texture Image Type: Color RGBA
  w.u32(1); // Continuation Image Count
  w.u8(0x02); // Compression Type: PNG
  w.u8(0x0f); // Texture Image Channels: R | G | B | A
  w.u16(0x0000); // Default attributes
  w.u32(pngByteLength);
  const declBlock = wrapBlock(U3D_BLOCK.TEXTURE_DECLARATION, w.toUint8Array());
  return buildModifierChainBlock(textureName, 2, [declBlock]);
}

function buildLitTextureShaderBlock(
  shaderName: string,
  materialName: string,
  textureName?: string,
): Uint8Array {
  const w = new RawWriter();
  w.str(shaderName);
  w.u32(0x00000001); // Lighting Enabled
  w.f32(0.0); // Alpha Test Reference
  w.u32(0x00000617); // ALWAYS
  w.u32(0x00000606); // FB_ALPHA_BLEND
  w.u32(1); // Render Pass Enable Flags (pass 0)
  const hasTexture = Boolean(textureName);
  w.u32(hasTexture ? 1 : 0); // Shader Channels
  w.u32(0); // Alpha Texture Channels
  w.str(materialName);

  if (textureName) {
    w.str(textureName);
    w.f32(1.0); // Texture Intensity
    w.u8(0); // Blend Function: 0 = Multiply (lit surface + specular highlights)
    w.u8(1); // Blend Source: 1 = Blend Constant
    w.f32(1.0); // Blend Constant
    w.u8(0x00); // Texture Mode: TM_NONE (use explicit mesh UVs)
    const identity = [
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ];
    for (const v of identity) w.f32(v); // Texture Transform Matrix
    for (const v of identity) w.f32(v); // Texture Wrap Transform Matrix
    w.u8(0); // Texture Repeat: clamp
  }

  return wrapBlock(U3D_BLOCK.LIT_TEXTURE_SHADER, w.toUint8Array());
}

function buildClodBaseMeshContinuationBlock(
  meshName: string,
  geometry: BusinessCard3DGeometry,
): Uint8Array {
  const bs = new U3DBitStreamWriter();

  bs.writeString(meshName);
  bs.writeU32(0); // Chain Index = 0
  bs.writeU32(geometry.stats.faceCount);
  bs.writeU32(geometry.stats.positionCount);
  bs.writeU32(geometry.stats.normalCount);
  bs.writeU32(0); // Base Diffuse Color Count
  bs.writeU32(0); // Base Specular Color Count
  bs.writeU32(geometry.stats.texCoordCount);

  for (const p of geometry.positions) {
    bs.writeF32(p.x);
    bs.writeF32(p.y);
    bs.writeF32(p.z);
  }

  for (const n of geometry.normals) {
    bs.writeF32(n.x);
    bs.writeF32(n.y);
    bs.writeF32(n.z);
  }

  for (const uv of geometry.texCoords) {
    bs.writeF32(uv.u);
    bs.writeF32(uv.v);
    bs.writeF32(uv.s);
    bs.writeF32(uv.t);
  }

  for (const face of geometry.faces) {
    bs.writeCompressedU32(U3D_AC_CONTEXT_BASE_SHADING_ID, face.shadingId);
    for (let corner = 0; corner < 3; corner += 1) {
      bs.writeCompressedU32(U3D_AC_STATIC_FULL + geometry.stats.positionCount, face.positions[corner]!);
      bs.writeCompressedU32(U3D_AC_STATIC_FULL + geometry.stats.normalCount, face.normals[corner]!);
      if (face.shadingId === 0 || face.shadingId === 1) {
        bs.writeCompressedU32(
          U3D_AC_STATIC_FULL + geometry.stats.texCoordCount,
          face.texCoords[corner]!,
        );
      }
    }
  }

  // Matches CIFXAuthorCLODEncoderX_S.cpp trailing U32(0)
  bs.writeU32(0);
  return wrapBlock(U3D_BLOCK.CLOD_BASE_MESH_CONTINUATION, bs.finish());
}

function buildTextureContinuationBlock(textureName: string, pngBytes: Uint8Array): Uint8Array {
  const w = new RawWriter();
  w.str(textureName);
  w.u32(0); // Continuation Image Index = 0
  w.bytes(pngBytes);
  return wrapBlock(U3D_BLOCK.TEXTURE_CONTINUATION, w.toUint8Array());
}

export interface EncodeBusinessCardU3DInput {
  geometry: BusinessCard3DGeometry;
  materials: Card3DMaterialProfile;
  frontPng: Uint8Array;
  backPng: Uint8Array;
  textureWidth: number;
  textureHeight: number;
}

export interface EncodedU3DModel {
  bytes: Uint8Array;
  declarationSize: number;
  fileSize: number;
  stats: {
    faceCount: number;
    positionCount: number;
    normalCount: number;
    texCoordCount: number;
    frontPngBytes: number;
    backPngBytes: number;
  };
}

/**
 * Serializes a complete ECMA-363 Base Profile (`0x00000000`) U3D binary stream
 * containing the beveled rounded card mesh, physical front/back PNG textures,
 * metallic edge material, and scene hierarchy ready for Adobe Acrobat Reader.
 */
export function encodeBusinessCardU3D(input: EncodeBusinessCardU3DInput): EncodedU3DModel {
  const meshName = "BusinessCardMesh";
  const nodeName = "BusinessCardNode";
  const frontMat = "CardFrontMat";
  const backMat = "CardBackMat";
  const edgeMat = "CardEdgeMat";
  const frontTex = "CardFrontTex";
  const backTex = "CardBackTex";
  const frontShader = "CardFrontShader";
  const backShader = "CardBackShader";
  const edgeShader = "CardEdgeShader";

  // Build File Header placeholder (block header 12 bytes + data 24 bytes = 36 bytes)
  const headerPayload = new RawWriter();
  headerPayload.i16(0); // Major Version = 0
  headerPayload.i16(0); // Minor Version = 0
  headerPayload.u32(0x00000000); // Base Profile (ECMA-363 compressed mode)
  headerPayload.u32(0); // Declaration Size (patched below)
  headerPayload.u64(0); // File Size (patched below)
  headerPayload.u32(106); // Character Encoding: 106 = UTF-8
  const fileHeaderBlock = wrapBlock(U3D_BLOCK.FILE_HEADER, headerPayload.toUint8Array());

  const sphere = {
    x: input.geometry.boundingSphere.center.x,
    y: input.geometry.boundingSphere.center.y,
    z: input.geometry.boundingSphere.center.z,
    radius: input.geometry.boundingSphere.radius,
  };

  // Canonical declaration order: Mesh Resource -> Textures -> Materials -> Shaders -> Node Chain
  const declarationBlocks: Uint8Array[] = [
    buildModifierChainBlock(
      meshName,
      1,
      [buildClodMeshDeclarationBlock(meshName, input.geometry)],
      sphere,
    ),
    buildTextureDeclarationChainBlock(frontTex, input.textureWidth, input.textureHeight, input.frontPng.length),
    buildTextureDeclarationChainBlock(backTex, input.textureWidth, input.textureHeight, input.backPng.length),
    buildMaterialResourceBlock(frontMat, input.materials.front),
    buildMaterialResourceBlock(backMat, input.materials.back),
    buildMaterialResourceBlock(edgeMat, input.materials.edge),
    buildLitTextureShaderBlock(frontShader, frontMat, frontTex),
    buildLitTextureShaderBlock(backShader, backMat, backTex),
    buildLitTextureShaderBlock(edgeShader, edgeMat),
    buildModifierChainBlock(nodeName, 0, [
      buildModelNodeBlock(nodeName, meshName),
      buildShadingModifierBlock(nodeName, 1, [frontShader, backShader, edgeShader]),
    ]),
  ];

  const continuationBlocks: Uint8Array[] = [
    buildPriorityUpdateBlock(256),
    buildClodBaseMeshContinuationBlock(meshName, input.geometry),
    buildTextureContinuationBlock(frontTex, input.frontPng),
    buildTextureContinuationBlock(backTex, input.backPng),
  ];

  let declarationSize = fileHeaderBlock.length;
  for (const b of declarationBlocks) declarationSize += b.length;

  let fileSize = declarationSize;
  for (const b of continuationBlocks) fileSize += b.length;

  const out = new Uint8Array(fileSize);
  let cursor = 0;
  out.set(fileHeaderBlock, cursor);
  cursor += fileHeaderBlock.length;
  for (const b of declarationBlocks) {
    out.set(b, cursor);
    cursor += b.length;
  }
  for (const b of continuationBlocks) {
    out.set(b, cursor);
    cursor += b.length;
  }

  // Patch DeclarationSize (offset 20) & FileSize U64 (offset 24) in File Header block
  const patchView = new DataView(out.buffer);
  patchView.setUint32(20, declarationSize >>> 0, true);
  patchView.setUint32(24, fileSize >>> 0, true);
  patchView.setUint32(28, Math.floor(fileSize / 0x100000000) >>> 0, true);

  return {
    bytes: out,
    declarationSize,
    fileSize,
    stats: {
      faceCount: input.geometry.stats.faceCount,
      positionCount: input.geometry.stats.positionCount,
      normalCount: input.geometry.stats.normalCount,
      texCoordCount: input.geometry.stats.texCoordCount,
      frontPngBytes: input.frontPng.length,
      backPngBytes: input.backPng.length,
    },
  };
}
