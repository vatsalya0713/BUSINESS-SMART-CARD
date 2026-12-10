export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface TexCoord4 {
  u: number;
  v: number;
  s: number;
  t: number;
}

export interface Card3DFace {
  shadingId: 0 | 1 | 2;
  positions: [number, number, number];
  normals: [number, number, number];
  texCoords: [number, number, number];
}

export interface BusinessCard3DGeometry {
  dimensions: {
    width: number;
    height: number;
    thickness: number;
    cornerRadius: number;
    bevelSize: number;
  };
  positions: Vec3[];
  normals: Vec3[];
  texCoords: TexCoord4[];
  faces: Card3DFace[];
  boundingSphere: {
    center: Vec3;
    radius: number;
  };
  stats: {
    positionCount: number;
    normalCount: number;
    texCoordCount: number;
    faceCount: number;
    frontFaceCount: number;
    backFaceCount: number;
    edgeFaceCount: number;
  };
}

export interface BuildCard3DGeometryOptions {
  /** Standard physical visiting card width in millimeters (3.5 in = 88.9 mm). */
  width?: number;
  /** Standard physical visiting card height in millimeters (2.0 in = 50.8 mm). */
  height?: number;
  /** Luxury laminated card thickness in millimeters (default 1.6 mm for crisp edge visibility). */
  thickness?: number;
  /** Rounded corner radius in millimeters. */
  cornerRadius?: number;
  /** Chamfer bevel depth in XY & Z in millimeters. */
  bevelSize?: number;
  /** Arc subdivisions per corner (default 8 -> 36 perimeter points). */
  cornerSegments?: number;
}

interface Point2D {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

function sampleRoundedRectPerimeter(
  halfW: number,
  halfH: number,
  radius: number,
  segmentsPerCorner: number,
): Point2D[] {
  const r = Math.max(0.25, Math.min(radius, halfW - 0.5, halfH - 0.5));
  const corners: Array<{ cx: number; cy: number; startAngle: number }> = [
    { cx: halfW - r, cy: halfH - r, startAngle: 0 },
    { cx: -(halfW - r), cy: halfH - r, startAngle: Math.PI / 2 },
    { cx: -(halfW - r), cy: -(halfH - r), startAngle: Math.PI },
    { cx: halfW - r, cy: -(halfH - r), startAngle: (3 * Math.PI) / 2 },
  ];

  const points: Point2D[] = [];
  for (const corner of corners) {
    for (let i = 0; i <= segmentsPerCorner; i += 1) {
      const angle = corner.startAngle + (i / segmentsPerCorner) * (Math.PI / 2);
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      points.push({
        x: corner.cx + r * cosA,
        y: corner.cy + r * sinA,
        nx: cosA,
        ny: sinA,
      });
    }
  }
  return points;
}

function normaliseVec3(x: number, y: number, z: number): Vec3 {
  const len = Math.hypot(x, y, z);
  if (len <= 1e-8) return { x: 0, y: 0, z: 1 };
  return { x: x / len, y: y / len, z: z / len };
}

/**
 * Generates an indexed triangular 3D mesh for a rounded, chamfer-beveled
 * physical business card with separate shading IDs for:
 * - `0`: Front face (+Z) with upright UVs
 * - `1`: Back face (-Z) with horizontally mirrored UVs so text/QR read left-to-right from -Z
 * - `2`: Metallic/branded beveled chamfer & perimeter thickness walls
 */
export function buildBusinessCard3DGeometry(
  options: BuildCard3DGeometryOptions = {},
): BusinessCard3DGeometry {
  const width = options.width ?? 88.9;
  const height = options.height ?? 50.8;
  const thickness = options.thickness ?? 1.6;
  const cornerRadius = options.cornerRadius ?? 4.0;
  const bevelSize = options.bevelSize ?? 0.35;
  const cornerSegments = options.cornerSegments ?? 8;

  const halfW = width / 2;
  const halfH = height / 2;
  const halfT = thickness / 2;
  const bevelZ = Math.min(bevelSize, halfT * 0.45);
  const wallHalfT = halfT - bevelZ;

  const outerLoop = sampleRoundedRectPerimeter(halfW, halfH, cornerRadius, cornerSegments);
  const innerLoop = sampleRoundedRectPerimeter(
    halfW - bevelSize,
    halfH - bevelSize,
    Math.max(0.2, cornerRadius - bevelSize),
    cornerSegments,
  );
  const ringCount = outerLoop.length;

  const positions: Vec3[] = [];
  const normals: Vec3[] = [];
  const texCoords: TexCoord4[] = [];
  const faces: Card3DFace[] = [];

  const pushPos = (x: number, y: number, z: number): number => {
    positions.push({ x, y, z });
    return positions.length - 1;
  };
  const pushNorm = (v: Vec3): number => {
    normals.push(v);
    return normals.length - 1;
  };
  const pushUv = (u: number, v: number): number => {
    texCoords.push({
      u: Math.max(0, Math.min(1, u)),
      v: Math.max(0, Math.min(1, v)),
      s: 0,
      t: 0,
    });
    return texCoords.length - 1;
  };

  // Canonical shared face & chamfer normals
  const frontNormalIdx = pushNorm({ x: 0, y: 0, z: 1 });
  const backNormalIdx = pushNorm({ x: 0, y: 0, z: -1 });
  const frontRimNormalIndices: number[] = [];
  const wallNormalIndices: number[] = [];
  const backRimNormalIndices: number[] = [];

  for (let i = 0; i < ringCount; i += 1) {
    const p = outerLoop[i]!;
    frontRimNormalIndices.push(pushNorm(normaliseVec3(p.nx * 0.72, p.ny * 0.72, 0.7)));
    wallNormalIndices.push(pushNorm(normaliseVec3(p.nx, p.ny, 0)));
    backRimNormalIndices.push(pushNorm(normaliseVec3(p.nx * 0.72, p.ny * 0.72, -0.7)));
  }

  // Front face (z = +halfT, CCW looking from +Z)
  const frontCenterPos = pushPos(0, 0, halfT);
  const frontCenterUv = pushUv(0.5, 0.5);
  const frontRingPos: number[] = [];
  const frontRingUv: number[] = [];

  for (let i = 0; i < ringCount; i += 1) {
    const p = innerLoop[i]!;
    frontRingPos.push(pushPos(p.x, p.y, halfT));
    const u = (p.x + halfW) / width;
    const v = (p.y + halfH) / height;
    frontRingUv.push(pushUv(u, v));
  }

  let frontFaceCount = 0;
  for (let i = 0; i < ringCount; i += 1) {
    const next = (i + 1) % ringCount;
    faces.push({
      shadingId: 0,
      positions: [frontCenterPos, frontRingPos[i]!, frontRingPos[next]!],
      normals: [frontNormalIdx, frontNormalIdx, frontNormalIdx],
      texCoords: [frontCenterUv, frontRingUv[i]!, frontRingUv[next]!],
    });
    frontFaceCount += 1;
  }

  // Back face (z = -halfT, CCW looking from -Z -> reversed winding relative to +Z)
  // U is mirrored horizontally (1 - u) so reading from the back side renders upright L->R.
  const backCenterPos = pushPos(0, 0, -halfT);
  const backCenterUv = pushUv(0.5, 0.5);
  const backRingPos: number[] = [];
  const backRingUv: number[] = [];

  for (let i = 0; i < ringCount; i += 1) {
    const p = innerLoop[i]!;
    backRingPos.push(pushPos(p.x, p.y, -halfT));
    const u = 1 - (p.x + halfW) / width;
    const v = (p.y + halfH) / height;
    backRingUv.push(pushUv(u, v));
  }

  let backFaceCount = 0;
  for (let i = 0; i < ringCount; i += 1) {
    const next = (i + 1) % ringCount;
    faces.push({
      shadingId: 1,
      positions: [backCenterPos, backRingPos[next]!, backRingPos[i]!],
      normals: [backNormalIdx, backNormalIdx, backNormalIdx],
      texCoords: [backCenterUv, backRingUv[next]!, backRingUv[i]!],
    });
    backFaceCount += 1;
  }

  // Outer perimeter rings at wall bounds (z = +wallHalfT, z = -wallHalfT)
  const outerTopRingPos: number[] = [];
  const outerBottomRingPos: number[] = [];
  for (let i = 0; i < ringCount; i += 1) {
    const p = outerLoop[i]!;
    outerTopRingPos.push(pushPos(p.x, p.y, wallHalfT));
    outerBottomRingPos.push(pushPos(p.x, p.y, -wallHalfT));
  }

  // Edge shading group (shadingId = 2): Front chamfer + vertical side wall + Back chamfer
  let edgeFaceCount = 0;
  for (let i = 0; i < ringCount; i += 1) {
    const next = (i + 1) % ringCount;

    // 1. Front chamfer quad (frontRing -> outerTopRing)
    faces.push({
      shadingId: 2,
      positions: [frontRingPos[i]!, outerTopRingPos[i]!, outerTopRingPos[next]!],
      normals: [frontRimNormalIndices[i]!, frontRimNormalIndices[i]!, frontRimNormalIndices[next]!],
      texCoords: [0, 0, 0],
    });
    faces.push({
      shadingId: 2,
      positions: [frontRingPos[i]!, outerTopRingPos[next]!, frontRingPos[next]!],
      normals: [frontRimNormalIndices[i]!, frontRimNormalIndices[next]!, frontRimNormalIndices[next]!],
      texCoords: [0, 0, 0],
    });

    // 2. Vertical side wall quad (outerTopRing -> outerBottomRing)
    faces.push({
      shadingId: 2,
      positions: [outerTopRingPos[i]!, outerBottomRingPos[i]!, outerBottomRingPos[next]!],
      normals: [wallNormalIndices[i]!, wallNormalIndices[i]!, wallNormalIndices[next]!],
      texCoords: [0, 0, 0],
    });
    faces.push({
      shadingId: 2,
      positions: [outerTopRingPos[i]!, outerBottomRingPos[next]!, outerTopRingPos[next]!],
      normals: [wallNormalIndices[i]!, wallNormalIndices[next]!, wallNormalIndices[next]!],
      texCoords: [0, 0, 0],
    });

    // 3. Back chamfer quad (outerBottomRing -> backRing)
    faces.push({
      shadingId: 2,
      positions: [outerBottomRingPos[i]!, backRingPos[i]!, backRingPos[next]!],
      normals: [backRimNormalIndices[i]!, backRimNormalIndices[i]!, backRimNormalIndices[next]!],
      texCoords: [0, 0, 0],
    });
    faces.push({
      shadingId: 2,
      positions: [outerBottomRingPos[i]!, backRingPos[next]!, outerBottomRingPos[next]!],
      normals: [backRimNormalIndices[i]!, backRimNormalIndices[next]!, backRimNormalIndices[next]!],
      texCoords: [0, 0, 0],
    });

    edgeFaceCount += 6;
  }

  const radius = Math.hypot(halfW, halfH, halfT);

  return {
    dimensions: {
      width,
      height,
      thickness,
      cornerRadius,
      bevelSize,
    },
    positions,
    normals,
    texCoords,
    faces,
    boundingSphere: {
      center: { x: 0, y: 0, z: 0 },
      radius,
    },
    stats: {
      positionCount: positions.length,
      normalCount: normals.length,
      texCoordCount: texCoords.length,
      faceCount: faces.length,
      frontFaceCount,
      backFaceCount,
      edgeFaceCount,
    },
  };
}
