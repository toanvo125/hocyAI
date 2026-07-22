import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

function buildRoom(scene) {
  const mats = {
    wall: new THREE.MeshLambertMaterial({ color: 0xF0F0F0 }),
    floor: new THREE.MeshLambertMaterial({ color: 0xE8DFC8 }),
    ceiling: new THREE.MeshLambertMaterial({ color: 0xFFFFFF }),
    table: new THREE.MeshLambertMaterial({ color: 0xF5F0E8 }),
    bucky: new THREE.MeshLambertMaterial({ color: 0xD0D8E4 }),
    metal: new THREE.MeshLambertMaterial({ color: 0xABB8C4 }),
    darkMetal: new THREE.MeshLambertMaterial({ color: 0x6E7E8A }),
    detector: new THREE.MeshLambertMaterial({ color: 0xC8D0D8 }),
    wallPanel: new THREE.MeshLambertMaterial({ color: 0xE0E8F0 }),
  };

  // Room: 6 × 5 × 3 (W × D × H)
  const RW = 6, RD = 5, RH = 3;

  // Floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.04, RD), mats.floor);
  floor.position.set(0, 0, 0);
  scene.add(floor);

  // Ceiling
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.04, RD), mats.ceiling);
  ceil.position.set(0, RH, 0);
  scene.add(ceil);

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(RW, RH, 0.08), mats.wall);
  backWall.position.set(0, RH/2, -RD/2);
  scene.add(backWall);

  // Front wall (partial)
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(RW, RH, 0.08), mats.wall);
  frontWall.position.set(0, RH/2, RD/2);
  scene.add(frontWall);

  // Left wall
  const lWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, RH, RD), mats.wall);
  lWall.position.set(-RW/2, RH/2, 0);
  scene.add(lWall);

  // Right wall
  const rWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, RH, RD), mats.wall);
  rWall.position.set(RW/2, RH/2, 0);
  scene.add(rWall);

  return mats;
}

function buildTable(scene, mats) {
  const group = new THREE.Group();

  // Tabletop
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 2.1), mats.table);
  top.position.set(0, 0, 0);
  group.add(top);

  // Bucky detector inset (slightly darker)
  const det = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.02, 0.43), mats.bucky);
  det.position.set(0, 0.04, 0);
  group.add(det);

  // Legs
  const legMat = mats.metal;
  const legGeo = new THREE.BoxGeometry(0.06, 0.8, 0.06);
  [[-0.3, -0.95], [0.3, -0.95], [-0.3, 0.95], [0.3, 0.95]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(x, -0.43, z);
    group.add(leg);
  });

  // Pedestal center
  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.2), mats.metal);
  ped.position.set(0, -0.55, 0);
  group.add(ped);

  group.position.set(0, 0.8, 0.3);
  scene.add(group);
  return group;
}

function buildWallBucky(scene, mats) {
  const group = new THREE.Group();

  // Panel
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.43, 0.06), mats.detector);
  group.add(panel);

  // Frame
  const frameMat = mats.metal;
  const fGeo = new THREE.BoxGeometry(0.48, 0.48, 0.04);
  const frame = new THREE.Mesh(fGeo, frameMat);
  frame.position.z = -0.04;
  group.add(frame);

  // Wall mount post
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.8, 0.06), mats.metal);
  post.position.y = 0;
  group.add(post);

  group.position.set(0, 1.45, -2.45);
  scene.add(group);
  return group;
}

function buildXrayTube(scene, mats) {
  const group = new THREE.Group();

  // Ceiling track
  const track = new THREE.Mesh(new THREE.BoxGeometry(4, 0.08, 0.08), mats.metal);
  track.position.set(0, 0, 0);
  group.add(track);

  // Arm from track down
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), mats.darkMetal);
  arm.position.set(0, -0.4, 0);
  group.add(arm);

  // Tube housing
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.45, 16), mats.metal);
  tube.rotation.z = Math.PI / 2;
  tube.position.set(0, -0.85, 0);
  group.add(tube);

  // Collimator box
  const coll = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), mats.darkMetal);
  coll.position.set(0, -1.1, 0);
  group.add(coll);

  group.position.set(0, 3, 0);
  scene.add(group);
  return group;
}

function buildPatient(scene, projection) {
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xF4C5A0 });
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x4A3728 });
  const clothMat = new THREE.MeshLambertMaterial({ color: 0x6495ED });
  const group = new THREE.Group();

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), skinMat);
  head.position.set(0, 0.12, 0);
  group.add(head);

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.5, 12), clothMat);
  torso.position.set(0, -0.15, 0);
  group.add(torso);

  // Hips
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.22, 12), clothMat);
  hips.position.set(0, -0.5, 0);
  group.add(hips);

  // Upper arms
  [-1, 1].forEach(side => {
    const ua = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.28, 8), skinMat);
    ua.position.set(side * 0.22, -0.04, 0);
    ua.rotation.z = side * 0.4;
    group.add(ua);

    const la = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.24, 8), skinMat);
    la.position.set(side * 0.32, -0.26, 0);
    la.rotation.z = side * 0.3;
    group.add(la);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.04), skinMat);
    hand.position.set(side * 0.36, -0.44, 0);
    group.add(hand);
  });

  // Legs
  [-1, 1].forEach(side => {
    const ul = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.38, 10), clothMat);
    ul.position.set(side * 0.08, -0.82, 0);
    group.add(ul);

    const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.36, 10), skinMat);
    ll.position.set(side * 0.08, -1.2, 0);
    group.add(ll);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.14), skinMat);
    foot.position.set(side * 0.08, -1.43, 0.04);
    group.add(foot);
  });

  // Position patient based on projection
  const id = projection.id;
  const isLying = ['lumbar_ap','lumbar_lateral','abdomen_ap','pelvis_ap','knee_ap','knee_lateral','hand_pa','hand_oblique','foot_ap','foot_oblique','chest_ap'].includes(id);

  if (isLying) {
    // Lying on table
    group.rotation.x = -Math.PI / 2;
    group.position.set(0, 0.87, 0.3); // on table surface
  } else {
    // Standing at wall bucky
    group.rotation.y = Math.PI; // facing wall
    group.position.set(0, 1.4, -1.9); // standing against wall bucky
  }

  scene.add(group);
  return group;
}

function buildBeam(scene, projection, patientPos, tubePos) {
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xFFD700, transparent: true, opacity: 0.12, side: THREE.DoubleSide,
  });

  // Pyramid geometry for beam
  const geo = new THREE.ConeGeometry(0.4, 1.5, 4);
  const beam = new THREE.Mesh(geo, beamMat);

  const id = projection.id;
  const isLying = ['lumbar_ap','lumbar_lateral','abdomen_ap','pelvis_ap','knee_ap','knee_lateral','hand_pa','hand_oblique','foot_ap','foot_oblique','chest_ap'].includes(id);

  if (isLying) {
    // Tube points down to patient on table
    beam.position.set(0, 1.6, 0.3);
    beam.rotation.x = Math.PI;
    beam.scale.set(1, 1.2, 1);
  } else {
    // Tube points to patient at wall
    beam.position.set(0, 1.45, -1.2);
    beam.rotation.x = -Math.PI / 2;
  }

  scene.add(beam);
  return beam;
}

function repositionTube(tubeGroup, projection) {
  const id = projection.id;
  const isLying = ['lumbar_ap','lumbar_lateral','abdomen_ap','pelvis_ap','knee_ap','knee_lateral','hand_pa','hand_oblique','foot_ap','foot_oblique','chest_ap'].includes(id);

  if (id === 'chest_lateral' || id === 'lumbar_lateral' || id === 'cervical_lateral' || id === 'knee_lateral') {
    // Lateral: tube to side
    tubeGroup.position.set(1.5, 3, id === 'chest_lateral' ? -1.9 : 0.3);
    tubeGroup.rotation.z = -Math.PI / 2;
  } else if (isLying) {
    // AP lying: tube overhead
    tubeGroup.position.set(0, 3, 0.3);
    tubeGroup.rotation.set(0, 0, 0);
  } else {
    // Standing PA/AP
    tubeGroup.position.set(0, 3, id === 'chest_pa' ? 1.2 : -1.2);
    tubeGroup.rotation.set(0, id === 'chest_pa' ? Math.PI : 0, 0);
  }
}

export default function Screen2_Room3D({ projection, patient, onBack, onNext }) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !projection) return;

    const canvas = canvasRef.current;
    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(w, h);
    renderer.setClearColor(0xC8D8E8);
    rendererRef.current = renderer;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xC8D8E8);

    // Lights
    const ambient = new THREE.AmbientLight(0xFFFFFF, 0.7);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xFFF5E0, 0.9);
    dirLight.position.set(3, 5, 3);
    scene.add(dirLight);
    const fillLight = new THREE.DirectionalLight(0xE0F0FF, 0.4);
    fillLight.position.set(-3, 3, -3);
    scene.add(fillLight);

    // Camera
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 50);
    camera.position.set(4.5, 3.5, 4.5);
    camera.lookAt(0, 1.2, 0);

    // Controls
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 1.2, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.update();

    // Build scene
    buildRoom(scene);
    const tableMats = {
      table: new THREE.MeshLambertMaterial({ color: 0xF5F0E8 }),
      bucky: new THREE.MeshLambertMaterial({ color: 0xD0D8E4 }),
      metal: new THREE.MeshLambertMaterial({ color: 0xABB8C4 }),
      darkMetal: new THREE.MeshLambertMaterial({ color: 0x6E7E8A }),
      detector: new THREE.MeshLambertMaterial({ color: 0xC8D0D8 }),
    };
    buildTable(scene, tableMats);
    buildWallBucky(scene, tableMats);
    const tubeGroup = buildXrayTube(scene, tableMats);
    repositionTube(tubeGroup, projection);
    buildPatient(scene, projection);
    buildBeam(scene, projection);

    // Animate
    let animId;
    function animate() {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    // Resize
    function onResize() {
      const pw = canvas.parentElement.clientWidth;
      const ph = canvas.parentElement.clientHeight;
      camera.aspect = pw / ph;
      camera.updateProjectionMatrix();
      renderer.setSize(pw, ph);
    }
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [projection]);

  return (
    <div className="screen s2-wrap">
      <canvas ref={canvasRef} className="s2-canvas" />

      {/* Top bar */}
      <div className="s2-topbar">
        <button className="btn-secondary" onClick={onBack}>← Quay lại</button>
        <div className="s2-topbar-center">
          <div className="s2-title">PHÒNG CHỤP X-QUANG</div>
          <div className="s2-proj-name">{projection?.nameVN}</div>
        </div>
        <div style={{ width: 90 }} />
      </div>

      {/* Side panel */}
      <div className="s2-side-panel">
        <div className="s2-panel-section">
          <h3>Hướng dẫn tư thế</h3>

          <div className="s2-info-row">
            <div className="s2-info-label">Tư thế bệnh nhân</div>
            <div className="s2-info-value">{projection?.patientPosition}</div>
          </div>
          <div className="s2-info-row">
            <div className="s2-info-label">Vị trí trung tâm tia</div>
            <div className="s2-info-value">{projection?.centralRay}</div>
          </div>
          <div className="s2-info-row">
            <div className="s2-info-label">Thu hẹp trường chiếu</div>
            <div className="s2-info-value">{projection?.collimation}</div>
          </div>
          <div className="s2-info-row">
            <div className="s2-info-label">Giải phẫu hiển thị</div>
            <div className="s2-info-value">{projection?.anatomy?.join(', ')}</div>
          </div>
        </div>

        <div className="s2-panel-section">
          <h3>Tham số tham khảo</h3>
          <div className="s2-ref-row">
            <span className="s2-ref-label">kVp</span>
            <span className="s2-ref-value">{projection?.optimalKvp.min}–{projection?.optimalKvp.max} kVp</span>
          </div>
          <div className="s2-ref-row">
            <span className="s2-ref-label">mAs</span>
            <span className="s2-ref-value">{projection?.optimalMas.min}–{projection?.optimalMas.max} mAs</span>
          </div>
          <div className="s2-ref-row">
            <span className="s2-ref-label">SID</span>
            <span className="s2-ref-value">{projection?.optimalSid} cm</span>
          </div>
          <div className="s2-ref-row">
            <span className="s2-ref-label">Lưới</span>
            <span className="s2-ref-value">{projection?.gridRequired ? 'Có lưới 12:1' : 'Không cần lưới'}</span>
          </div>
        </div>

        <div style={{ padding: '10px 18px', fontSize: 11, color: '#78909C', borderBottom: '1px solid #E3EAF2' }}>
          Dùng chuột để xoay và phóng to khung cảnh 3D
        </div>

        <div className="s2-panel-footer">
          <button className="btn-next" onClick={onNext}>
            TIẾP THEO: CÀI THÔNG SỐ →
          </button>
        </div>
      </div>
    </div>
  );
}
