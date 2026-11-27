import * as THREE from 'three';
import { AidCategoryId } from '../types/aid';

export interface Built3DModel {
  group: THREE.Group;
  dispose: () => void;
}

function createMaterials() {
  const chrome = new THREE.MeshPhysicalMaterial({
    color: '#E2E6EC',
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 0.45,
    anisotropy: 0.7,
  });

  const navy = new THREE.MeshPhysicalMaterial({
    color: '#121215',
    metalness: 0.25,
    roughness: 0.38,
    clearcoat: 0.4,
  });

  const coral = new THREE.MeshPhysicalMaterial({
    color: '#D90429',
    metalness: 0.14,
    roughness: 0.22,
    clearcoat: 0.85,
  });

  const darkRubber = new THREE.MeshStandardMaterial({
    color: '#1C1D20',
    metalness: 0.08,
    roughness: 0.78,
  });

  const cushion = new THREE.MeshStandardMaterial({
    color: '#1F1F24',
    metalness: 0.06,
    roughness: 0.62,
  });

  const cream = new THREE.MeshPhysicalMaterial({
    color: '#F7F7F9',
    metalness: 0.04,
    roughness: 0.28,
    clearcoat: 0.45,
  });

  const carbon = new THREE.MeshPhysicalMaterial({
    color: '#1E1F23',
    metalness: 0.6,
    roughness: 0.24,
    clearcoat: 0.85,
  });

  const amberGlass = new THREE.MeshPhysicalMaterial({
    color: '#B80C24',
    metalness: 0.08,
    roughness: 0.14,
    clearcoat: 1.0,
  });

  const sage = new THREE.MeshStandardMaterial({
    color: '#D90429',
    metalness: 0.2,
    roughness: 0.35,
  });

  return {
    chrome,
    navy,
    coral,
    darkRubber,
    cushion,
    cream,
    carbon,
    amberGlass,
    sage,
  };
}

export function buildAid3DModel(category: AidCategoryId): Built3DModel {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const mats = createMaterials();
  const materialList = Object.values(mats);

  const track = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };

  if (category === 'cadeira_rodas') {
    // 1. Padded Seat & Backrest
    const seatGeo = track(new THREE.BoxGeometry(0.95, 0.11, 0.92));
    const seat = new THREE.Mesh(seatGeo, mats.cushion);
    seat.position.set(0, 0.05, 0.04);
    seat.castShadow = true;
    root.add(seat);

    const backGeo = track(new THREE.BoxGeometry(0.95, 0.88, 0.11));
    const back = new THREE.Mesh(backGeo, mats.cushion);
    back.position.set(0, 0.56, -0.44);
    back.rotation.x = -0.1;
    back.castShadow = true;
    root.add(back);

    // 2. Side Frame Tubes & Armrests
    const railGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 16));
    const armGeo = track(new THREE.BoxGeometry(0.1, 0.08, 0.72));
    const pushGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 16));
    const handleGeo = track(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 16));

    [-0.5, 0.5].forEach((side) => {
      const lowerRail = new THREE.Mesh(railGeo, mats.chrome);
      lowerRail.rotation.x = Math.PI / 2;
      lowerRail.position.set(side, -0.04, 0.02);
      root.add(lowerRail);

      const post = new THREE.Mesh(pushGeo, mats.chrome);
      post.position.set(side, 0.48, -0.46);
      post.rotation.x = -0.1;
      root.add(post);

      const handle = new THREE.Mesh(handleGeo, mats.coral);
      handle.rotation.x = Math.PI / 2;
      handle.position.set(side, 1.05, -0.62);
      root.add(handle);

      const arm = new THREE.Mesh(armGeo, mats.navy);
      arm.position.set(side, 0.38, -0.02);
      arm.castShadow = true;
      root.add(arm);
    });

    // 3. Large Rear Wheels with Spokes & Handrims
    const tireGeo = track(new THREE.TorusGeometry(0.54, 0.065, 18, 48));
    const handrimGeo = track(new THREE.TorusGeometry(0.45, 0.02, 12, 48));
    const hubGeo = track(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 20));
    const spokeGeo = track(new THREE.CylinderGeometry(0.012, 0.012, 0.98, 8));

    [-0.58, 0.58].forEach((side) => {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(side, -0.25, -0.18);
      wheelGroup.rotation.y = Math.PI / 2;

      const tire = new THREE.Mesh(tireGeo, mats.darkRubber);
      tire.castShadow = true;
      wheelGroup.add(tire);

      const handrim = new THREE.Mesh(handrimGeo, mats.chrome);
      handrim.position.z = side > 0 ? 0.06 : -0.06;
      wheelGroup.add(handrim);

      const hub = new THREE.Mesh(hubGeo, mats.coral);
      hub.rotation.x = Math.PI / 2;
      wheelGroup.add(hub);

      for (let i = 0; i < 6; i++) {
        const spoke = new THREE.Mesh(spokeGeo, mats.chrome);
        spoke.rotation.z = (i * Math.PI) / 6;
        wheelGroup.add(spoke);
      }
      root.add(wheelGroup);
    });

    // 4. Front Casters & Footrests
    const casterGeo = track(new THREE.TorusGeometry(0.16, 0.04, 14, 28));
    const forkGeo = track(new THREE.CylinderGeometry(0.026, 0.026, 0.52, 12));
    const footGeo = track(new THREE.BoxGeometry(0.36, 0.04, 0.28));

    [-0.44, 0.44].forEach((side) => {
      const fork = new THREE.Mesh(forkGeo, mats.chrome);
      fork.position.set(side, -0.35, 0.52);
      fork.rotation.x = 0.18;
      root.add(fork);

      const caster = new THREE.Mesh(casterGeo, mats.darkRubber);
      caster.rotation.y = Math.PI / 2;
      caster.position.set(side, -0.62, 0.56);
      caster.castShadow = true;
      root.add(caster);

      const foot = new THREE.Mesh(footGeo, mats.navy);
      foot.position.set(side * 0.55, -0.52, 0.72);
      foot.rotation.x = 0.12;
      root.add(foot);
    });

    root.position.y = -0.1;
  } else if (category === 'cadeira_higienica') {
    // 1. Hygienic U-Shaped Seat & Lid Rim
    const seatRingGeo = track(new THREE.TorusGeometry(0.42, 0.1, 18, 42));
    const seatRing = new THREE.Mesh(seatRingGeo, mats.cream);
    seatRing.rotation.x = Math.PI / 2;
    seatRing.position.set(0, 0.05, 0.04);
    seatRing.castShadow = true;
    root.add(seatRing);

    // 2. Removable Sanitary Bucket underneath
    const bucketGeo = track(new THREE.CylinderGeometry(0.34, 0.28, 0.34, 32));
    const bucket = new THREE.Mesh(bucketGeo, mats.navy);
    bucket.position.set(0, -0.18, 0.04);
    bucket.castShadow = true;
    root.add(bucket);

    // 3. Backrest Cushion
    const backGeo = track(new THREE.BoxGeometry(0.86, 0.46, 0.11));
    const back = new THREE.Mesh(backGeo, mats.cushion);
    back.position.set(0, 0.68, -0.44);
    back.castShadow = true;
    root.add(back);

    // 4. Four Aluminum Legs + Casters/Feet + Armrests
    const legGeo = track(new THREE.CylinderGeometry(0.032, 0.028, 0.92, 16));
    const backPostGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 0.92, 16));
    const armGeo = track(new THREE.BoxGeometry(0.09, 0.07, 0.68));
    const footGeo = track(new THREE.SphereGeometry(0.06, 16, 16));

    [
      [-0.44, 0.38],
      [0.44, 0.38],
      [-0.44, -0.42],
      [0.44, -0.42],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.chrome);
      leg.position.set(lx, -0.38, lz);
      leg.castShadow = true;
      root.add(leg);

      const tip = new THREE.Mesh(footGeo, mats.coral);
      tip.position.set(lx, -0.84, lz);
      root.add(tip);
    });

    [-0.44, 0.44].forEach((side) => {
      const post = new THREE.Mesh(backPostGeo, mats.chrome);
      post.position.set(side, 0.48, -0.44);
      root.add(post);

      const arm = new THREE.Mesh(armGeo, mats.navy);
      arm.position.set(side, 0.36, -0.02);
      arm.castShadow = true;
      root.add(arm);
    });

    root.position.y = 0.05;
  } else if (category === 'muletas') {
    // Pair of Ergonomic Forearm Crutches
    const shaftGeo = track(new THREE.CylinderGeometry(0.032, 0.026, 1.55, 16));
    const lowerGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 0.55, 16));
    const gripGeo = track(new THREE.CylinderGeometry(0.044, 0.044, 0.28, 16));
    const cuffGeo = track(new THREE.TorusGeometry(0.14, 0.038, 14, 28, Math.PI * 1.3));
    const tipGeo = track(new THREE.CylinderGeometry(0.045, 0.068, 0.11, 20));
    const collarGeo = track(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 16));

    [-0.36, 0.36].forEach((offsetX, idx) => {
      const crutch = new THREE.Group();
      crutch.position.set(offsetX, 0, idx === 0 ? 0.06 : -0.06);
      crutch.rotation.z = idx === 0 ? 0.08 : -0.08;
      crutch.rotation.y = idx === 0 ? 0.22 : -0.22;

      const shaft = new THREE.Mesh(shaftGeo, mats.chrome);
      shaft.position.y = 0.12;
      shaft.castShadow = true;
      crutch.add(shaft);

      const lower = new THREE.Mesh(lowerGeo, mats.chrome);
      lower.position.y = -0.68;
      crutch.add(lower);

      const collar = new THREE.Mesh(collarGeo, mats.coral);
      collar.position.y = -0.42;
      crutch.add(collar);

      const grip = new THREE.Mesh(gripGeo, mats.navy);
      grip.rotation.x = Math.PI / 2;
      grip.position.set(0, 0.34, 0.14);
      grip.castShadow = true;
      crutch.add(grip);

      const cuff = new THREE.Mesh(cuffGeo, mats.coral);
      cuff.rotation.x = Math.PI / 2;
      cuff.rotation.z = Math.PI * 0.85;
      cuff.position.set(0, 0.84, -0.04);
      cuff.castShadow = true;
      crutch.add(cuff);

      const tip = new THREE.Mesh(tipGeo, mats.darkRubber);
      tip.position.y = -0.96;
      crutch.add(tip);

      root.add(crutch);
    });
  } else if (category === 'andadores') {
    // 4-Legged Articulated Aluminum Walker with Front Wheels
    const legGeo = track(new THREE.CylinderGeometry(0.032, 0.028, 1.38, 16));
    const crossGeo = track(new THREE.CylinderGeometry(0.028, 0.028, 1.02, 16));
    const sideBarGeo = track(new THREE.CylinderGeometry(0.028, 0.028, 0.78, 16));
    const gripGeo = track(new THREE.CylinderGeometry(0.046, 0.046, 0.36, 16));
    const wheelGeo = track(new THREE.TorusGeometry(0.11, 0.036, 14, 28));
    const tipGeo = track(new THREE.CylinderGeometry(0.04, 0.056, 0.09, 16));

    // Four vertical legs
    [
      [-0.5, 0.38, true],
      [0.5, 0.38, true],
      [-0.54, -0.38, false],
      [0.54, -0.38, false],
    ].forEach(([lx, lz, hasWheel]) => {
      const leg = new THREE.Mesh(legGeo, mats.chrome);
      leg.position.set(lx as number, 0, lz as number);
      leg.castShadow = true;
      root.add(leg);

      if (hasWheel) {
        const w = new THREE.Mesh(wheelGeo, mats.coral);
        w.rotation.y = Math.PI / 2;
        w.position.set(lx as number, -0.68, lz as number);
        w.castShadow = true;
        root.add(w);
      } else {
        const tip = new THREE.Mesh(tipGeo, mats.darkRubber);
        tip.position.set(lx as number, -0.69, lz as number);
        root.add(tip);
      }
    });

    // Front crossbars
    [0.58, 0.02].forEach((yPos) => {
      const bar = new THREE.Mesh(crossGeo, mats.chrome);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, yPos, 0.38);
      root.add(bar);
    });

    // Side rails & Coral/Navy Ergonomic Grips
    [-0.52, 0.52].forEach((side) => {
      const topBar = new THREE.Mesh(sideBarGeo, mats.chrome);
      topBar.rotation.x = Math.PI / 2;
      topBar.position.set(side, 0.68, 0);
      root.add(topBar);

      const midBar = new THREE.Mesh(sideBarGeo, mats.chrome);
      midBar.rotation.x = Math.PI / 2;
      midBar.position.set(side, -0.1, 0);
      root.add(midBar);

      const grip = new THREE.Mesh(gripGeo, mats.navy);
      grip.rotation.x = Math.PI / 2;
      grip.position.set(side, 0.68, -0.18);
      grip.castShadow = true;
      root.add(grip);
    });
  } else if (category === 'cama_hospitalar') {
    // Articulated Hospital Bed with Side Rails & Wheels
    const baseGeo = track(new THREE.BoxGeometry(1.75, 0.1, 0.95));
    const base = new THREE.Mesh(baseGeo, mats.chrome);
    base.position.set(0, -0.34, 0);
    base.castShadow = true;
    root.add(base);

    // 4 Locking Casters
    const legPostGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 14));
    const wheelGeo = track(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 20));
    [
      [-0.78, -0.4],
      [0.78, -0.4],
      [-0.78, 0.4],
      [0.78, 0.4],
    ].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(legPostGeo, mats.chrome);
      leg.position.set(px, -0.5, pz);
      root.add(leg);

      const wheel = new THREE.Mesh(wheelGeo, mats.darkRubber);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(px, -0.68, pz);
      root.add(wheel);
    });

    // Articulated Mattress (flat lower + inclined backrest)
    const lowerMatGeo = track(new THREE.BoxGeometry(1.02, 0.18, 0.88));
    const lowerMat = new THREE.Mesh(lowerMatGeo, mats.cream);
    lowerMat.position.set(0.32, -0.16, 0);
    lowerMat.castShadow = true;
    root.add(lowerMat);

    const upperMatGeo = track(new THREE.BoxGeometry(0.72, 0.18, 0.88));
    const upperMat = new THREE.Mesh(upperMatGeo, mats.cream);
    upperMat.position.set(-0.46, 0.02, 0);
    upperMat.rotation.z = -0.42;
    upperMat.castShadow = true;
    root.add(upperMat);

    // Coral Accent Blanket & Pillow
    const blanketGeo = track(new THREE.BoxGeometry(0.68, 0.2, 0.9));
    const blanket = new THREE.Mesh(blanketGeo, mats.coral);
    blanket.position.set(0.48, -0.15, 0);
    root.add(blanket);

    const pillowGeo = track(new THREE.BoxGeometry(0.28, 0.1, 0.56));
    const pillow = new THREE.Mesh(pillowGeo, mats.navy);
    pillow.position.set(-0.56, 0.16, 0);
    pillow.rotation.z = -0.42;
    root.add(pillow);

    // Headboard & Footboard
    const headGeo = track(new THREE.BoxGeometry(0.08, 0.72, 0.96));
    const head = new THREE.Mesh(headGeo, mats.navy);
    head.position.set(-0.9, 0.04, 0);
    head.castShadow = true;
    root.add(head);

    const footGeo = track(new THREE.BoxGeometry(0.08, 0.52, 0.96));
    const foot = new THREE.Mesh(footGeo, mats.navy);
    foot.position.set(0.9, -0.06, 0);
    foot.castShadow = true;
    root.add(foot);

    // Dual Side Safety Rails
    const railTopGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 1.25, 14));
    const railPostGeo = track(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 12));
    [-0.49, 0.49].forEach((rz) => {
      const topBar = new THREE.Mesh(railTopGeo, mats.chrome);
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(0, 0.18, rz);
      root.add(topBar);

      [-0.45, 0, 0.45].forEach((rx) => {
        const post = new THREE.Mesh(railPostGeo, mats.chrome);
        post.position.set(rx, 0.01, rz);
        root.add(post);
      });
    });

    root.rotation.y = -0.35;
  } else if (category === 'tipoia') {
    // Orthopedic Arm Sling (Tipóia): Ergonomic Forearm Cradle + Shoulder Strap + Crimson Pad + Buckles
    const cradleGeo = track(new THREE.CylinderGeometry(0.28, 0.25, 1.32, 24, 1, false, 0, Math.PI * 1.15));
    const cradle = new THREE.Mesh(cradleGeo, mats.cushion);
    cradle.rotation.z = Math.PI / 2;
    cradle.rotation.x = Math.PI * 0.42;
    cradle.position.set(0, -0.32, 0.08);
    cradle.castShadow = true;
    root.add(cradle);

    // Inner white breathable mesh trim along top edge
    const trimGeo = track(new THREE.BoxGeometry(1.3, 0.06, 0.34));
    const trim = new THREE.Mesh(trimGeo, mats.cream);
    trim.position.set(0, -0.14, 0.08);
    root.add(trim);

    // Closed elbow cap at back end
    const elbowGeo = track(new THREE.SphereGeometry(0.26, 20, 16));
    const elbow = new THREE.Mesh(elbowGeo, mats.navy);
    elbow.scale.set(0.75, 1.05, 0.95);
    elbow.position.set(-0.62, -0.26, 0.08);
    elbow.castShadow = true;
    root.add(elbow);

    // Crimson PANC medical front pocket / strap accent + thumb loop
    const accentBandGeo = track(new THREE.BoxGeometry(0.45, 0.32, 0.42));
    const accentBand = new THREE.Mesh(accentBandGeo, mats.coral);
    accentBand.position.set(0.24, -0.28, 0.12);
    accentBand.castShadow = true;
    root.add(accentBand);

    const thumbLoopGeo = track(new THREE.TorusGeometry(0.11, 0.032, 12, 24));
    const thumbLoop = new THREE.Mesh(thumbLoopGeo, mats.cream);
    thumbLoop.position.set(0.62, -0.08, 0.14);
    thumbLoop.rotation.y = Math.PI / 2;
    root.add(thumbLoop);

    // Diagonal over-shoulder support strap
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.42, -0.12, 0.2),
      new THREE.Vector3(0.28, 0.55, 0.24),
      new THREE.Vector3(-0.08, 0.95, 0.02),
      new THREE.Vector3(-0.42, 0.62, -0.22),
      new THREE.Vector3(-0.56, -0.1, -0.06),
    ]);
    const strapGeo = track(new THREE.TubeGeometry(strapCurve, 44, 0.045, 12, false));
    const strap = new THREE.Mesh(strapGeo, mats.navy);
    strap.scale.set(1, 1, 1.45);
    strap.castShadow = true;
    root.add(strap);

    // Padded crimson shoulder cushion at top of strap
    const padGeo = track(new THREE.CapsuleGeometry(0.085, 0.46, 10, 18));
    const pad = new THREE.Mesh(padGeo, mats.coral);
    pad.position.set(-0.08, 0.92, 0.02);
    pad.rotation.z = Math.PI / 2.2;
    pad.rotation.y = 0.55;
    pad.castShadow = true;
    root.add(pad);

    // Chrome quick-release buckles / D-rings
    const ringGeo = track(new THREE.TorusGeometry(0.075, 0.02, 10, 22));
    [
      [0.42, -0.12, 0.22],
      [-0.56, -0.1, -0.06],
    ].forEach(([rx, ry, rz]) => {
      const ring = new THREE.Mesh(ringGeo, mats.chrome);
      ring.position.set(rx, ry, rz);
      root.add(ring);
    });

    root.rotation.y = 0.28;
  } else if (category === 'bota_ortopedica') {
    // Orthopedic Walker Boot (Bota Ortopédica): Rocker Sole + Rigid Shell + Chrome Uprights + Red/White Straps
    // 1. Curved Rocker-Bottom Non-Slip Rubber Sole
    const soleBaseGeo = track(new THREE.BoxGeometry(0.56, 0.14, 1.06));
    const soleBase = new THREE.Mesh(soleBaseGeo, mats.darkRubber);
    soleBase.position.set(0, -0.82, 0.18);
    soleBase.castShadow = true;
    root.add(soleBase);

    const toeCurveGeo = track(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 20, 1, false, 0, Math.PI));
    const toeCurve = new THREE.Mesh(toeCurveGeo, mats.darkRubber);
    toeCurve.rotation.z = Math.PI / 2;
    toeCurve.rotation.x = Math.PI / 2;
    toeCurve.position.set(0, -0.78, 0.68);
    toeCurve.scale.set(0.45, 1, 0.7);
    root.add(toeCurve);

    // Crimson midsole stripe
    const midStripeGeo = track(new THREE.BoxGeometry(0.58, 0.045, 1.04));
    const midStripe = new THREE.Mesh(midStripeGeo, mats.coral);
    midStripe.position.set(0, -0.74, 0.18);
    root.add(midStripe);

    // 2. Plush Black Inner Boot Liner (Foot + Calf Shaft)
    const footLinerGeo = track(new THREE.BoxGeometry(0.46, 0.34, 0.88));
    const footLiner = new THREE.Mesh(footLinerGeo, mats.cushion);
    footLiner.position.set(0, -0.56, 0.16);
    footLiner.castShadow = true;
    root.add(footLiner);

    const shaftLinerGeo = track(new THREE.CylinderGeometry(0.26, 0.22, 1.16, 24));
    const shaftLiner = new THREE.Mesh(shaftLinerGeo, mats.cushion);
    shaftLiner.position.set(0, 0.08, -0.14);
    shaftLiner.castShadow = true;
    root.add(shaftLiner);

    // Soft white collar rim at top
    const collarRimGeo = track(new THREE.TorusGeometry(0.265, 0.045, 14, 28));
    const collarRim = new THREE.Mesh(collarRimGeo, mats.cream);
    collarRim.rotation.x = Math.PI / 2;
    collarRim.position.set(0, 0.66, -0.14);
    root.add(collarRim);

    // 3. Molded White Rigid Back Shell & Heel Cup
    const backShellGeo = track(new THREE.CylinderGeometry(0.285, 0.24, 1.05, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8));
    const backShell = new THREE.Mesh(backShellGeo, mats.cream);
    backShell.position.set(0, 0.02, -0.15);
    root.add(backShell);

    // 4. Dual Brushed Aluminum/Chrome Lateral Struts & Ankle Pivot Hinges
    const strutGeo = track(new THREE.BoxGeometry(0.06, 1.28, 0.14));
    const hingeGeo = track(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 20));
    [-0.29, 0.29].forEach((sideX) => {
      const strut = new THREE.Mesh(strutGeo, mats.chrome);
      strut.position.set(sideX, 0.04, -0.12);
      strut.castShadow = true;
      root.add(strut);

      const hinge = new THREE.Mesh(hingeGeo, mats.coral);
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(sideX, -0.54, -0.12);
      root.add(hinge);
    });

    // 5. Four Crimson & White Velcro Immobilization Straps
    const strapBandGeo = track(new THREE.TorusGeometry(0.285, 0.034, 10, 28));
    [0.45, 0.12, -0.22].forEach((sy, idx) => {
      const band = new THREE.Mesh(strapBandGeo, idx % 2 === 0 ? mats.coral : mats.cream);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, sy, -0.14);
      root.add(band);
    });

    const instepStrapGeo = track(new THREE.BoxGeometry(0.54, 0.09, 0.16));
    const instepStrap = new THREE.Mesh(instepStrapGeo, mats.coral);
    instepStrap.position.set(0, -0.44, 0.34);
    instepStrap.rotation.x = 0.25;
    root.add(instepStrap);

    root.rotation.y = -0.48;
  } else if (category === 'protese_perna') {
    // Custom Carbon-Fiber & Titanium Leg Prosthesis
    // 1. Sculpted Anatomical Socket (LatheGeometry)
    const socketPoints = [
      new THREE.Vector2(0.09, -0.25),
      new THREE.Vector2(0.15, -0.05),
      new THREE.Vector2(0.22, 0.25),
      new THREE.Vector2(0.25, 0.52),
      new THREE.Vector2(0.22, 0.54),
      new THREE.Vector2(0.19, 0.25),
      new THREE.Vector2(0.12, -0.05),
      new THREE.Vector2(0.06, -0.25),
    ];
    const socketGeo = track(new THREE.LatheGeometry(socketPoints, 32));
    const socket = new THREE.Mesh(socketGeo, mats.carbon);
    socket.position.set(0, 0.42, 0);
    socket.castShadow = true;
    root.add(socket);

    // Coral comfort liner rim
    const linerGeo = track(new THREE.TorusGeometry(0.23, 0.032, 16, 36));
    const liner = new THREE.Mesh(linerGeo, mats.coral);
    liner.rotation.x = Math.PI / 2;
    liner.position.set(0, 0.94, 0);
    root.add(liner);

    // 2. Precision Titanium Knee/Coupler Joint
    const jointGeo = track(new THREE.CylinderGeometry(0.095, 0.095, 0.16, 24));
    const joint = new THREE.Mesh(jointGeo, mats.chrome);
    joint.position.set(0, 0.1, 0);
    joint.castShadow = true;
    root.add(joint);

    // 3. Pylon Rod
    const pylonGeo = track(new THREE.CylinderGeometry(0.045, 0.042, 0.72, 20));
    const pylon = new THREE.Mesh(pylonGeo, mats.chrome);
    pylon.position.set(0, -0.3, 0);
    pylon.castShadow = true;
    root.add(pylon);

    // 4. Curved Carbon-Fiber Dynamic Foot Blade
    const bladeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.62, -0.02),
      new THREE.Vector3(0, -0.82, 0.02),
      new THREE.Vector3(0, -0.9, 0.26),
      new THREE.Vector3(0, -0.9, 0.58),
    ]);
    const bladeGeo = track(new THREE.TubeGeometry(bladeCurve, 32, 0.055, 16, false));
    const blade = new THREE.Mesh(bladeGeo, mats.carbon);
    blade.scale.set(1.6, 0.65, 1);
    blade.castShadow = true;
    root.add(blade);

    const soleGeo = track(new THREE.BoxGeometry(0.22, 0.04, 0.55));
    const sole = new THREE.Mesh(soleGeo, mats.coral);
    sole.position.set(0, -0.63, 0.26);
    sole.rotation.x = 0.06;
    root.add(sole);

    root.rotation.y = -0.55;
  } else if (category === 'fraldas_geriatricas') {
    // Upright Care Pack + Folded Cushioned Diaper Brief
    const packGeo = track(new THREE.BoxGeometry(0.86, 1.05, 0.52));
    const pack = new THREE.Mesh(packGeo, mats.cream);
    pack.position.set(-0.22, 0.05, -0.08);
    pack.rotation.y = 0.22;
    pack.castShadow = true;
    root.add(pack);

    const bandGeo = track(new THREE.BoxGeometry(0.88, 0.28, 0.54));
    const band = new THREE.Mesh(bandGeo, mats.navy);
    band.position.set(-0.22, 0.16, -0.08);
    band.rotation.y = 0.22;
    root.add(band);

    const badgeGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.56, 24));
    const badge = new THREE.Mesh(badgeGeo, mats.coral);
    badge.rotation.x = Math.PI / 2;
    badge.rotation.z = 0.22;
    badge.position.set(-0.22, 0.16, -0.08);
    root.add(badge);

    // Folded soft diaper in front
    const briefGeo = track(new THREE.BoxGeometry(0.58, 0.26, 0.42));
    const brief = new THREE.Mesh(briefGeo, mats.cream);
    brief.position.set(0.38, -0.35, 0.3);
    brief.rotation.y = -0.35;
    brief.castShadow = true;
    root.add(brief);

    const tabGeo = track(new THREE.BoxGeometry(0.66, 0.08, 0.14));
    const tab = new THREE.Mesh(tabGeo, mats.sage);
    tab.position.set(0.38, -0.25, 0.3);
    tab.rotation.y = -0.35;
    root.add(tab);
  } else {
    // 'medicacoes': Prescription Amber Bottle + Medical Cross + Blister Pill Pack
    const bottleGeo = track(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 32));
    const bottle = new THREE.Mesh(bottleGeo, mats.amberGlass);
    bottle.position.set(-0.28, -0.04, 0);
    bottle.castShadow = true;
    root.add(bottle);

    const labelGeo = track(new THREE.CylinderGeometry(0.328, 0.328, 0.48, 32, 1, true, -1.1, 2.2));
    const label = new THREE.Mesh(labelGeo, mats.cream);
    label.position.set(-0.28, -0.04, 0);
    label.rotation.y = 0.3;
    root.add(label);

    const capGeo = track(new THREE.CylinderGeometry(0.28, 0.3, 0.2, 24));
    const cap = new THREE.Mesh(capGeo, mats.cream);
    cap.position.set(-0.28, 0.5, 0);
    cap.castShadow = true;
    root.add(cap);

    // Red/Coral Medical Cross Emblem on bottle front
    const crossV = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.24, 0.04)), mats.coral);
    crossV.position.set(-0.28, -0.04, 0.33);
    root.add(crossV);
    const crossH = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.08, 0.04)), mats.coral);
    crossH.position.set(-0.28, -0.04, 0.33);
    root.add(crossH);

    // Metallic Blister Pack with 6 Two-Tone Capsules
    const blisterGeo = track(new THREE.BoxGeometry(0.62, 0.06, 0.84));
    const blister = new THREE.Mesh(blisterGeo, mats.chrome);
    blister.position.set(0.38, -0.35, 0.2);
    blister.rotation.set(0.22, -0.35, -0.1);
    blister.castShadow = true;
    root.add(blister);

    const pillGeo = track(new THREE.CapsuleGeometry(0.055, 0.08, 8, 12));
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        const pill = new THREE.Mesh(pillGeo, (row + col) % 2 === 0 ? mats.coral : mats.navy);
        pill.rotation.z = Math.PI / 2;
        pill.position.set((col - 0.5) * 0.24, 0.055, (row - 1) * 0.22);
        blister.add(pill);
      }
    }
  }

  return {
    group: root,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materialList.forEach((m) => m.dispose());
    },
  };
}
