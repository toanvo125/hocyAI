import React, { useState } from 'react';
import Screen1_PatientForm from './screens/Screen1_PatientForm.jsx';
import Screen2_Room3D from './screens/Screen2_Room3D.jsx';
import Screen3_Parameters from './screens/Screen3_Parameters.jsx';
import Screen4_ImageView from './screens/Screen4_ImageView.jsx';
import Screen5_Evaluation from './screens/Screen5_Evaluation.jsx';
import Screen6_Report from './screens/Screen6_Report.jsx';
import { PROJECTIONS } from './data/projections.js';
import { renderXray } from './utils/xrayRenderer.js';

const DEFAULT_PATIENT = { name: '', dob: '', gender: 'Nam', id: '', doctorName: '', indication: '' };
const DEFAULT_PARAMS = { kvp: 80, mas: 10, sid: 100, grid: false };

export default function App() {
  const [screen, setScreen] = useState(1);
  const [patient, setPatient] = useState(DEFAULT_PATIENT);
  const [projectionId, setProjectionId] = useState(null);
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [xrayImageUrl, setXrayImageUrl] = useState(null);
  const [scores, setScores] = useState(null);
  const [exposing, setExposing] = useState(false);

  const projection = projectionId ? PROJECTIONS.find(p => p.id === projectionId) : null;

  function goTo(n) { setScreen(n); }

  function handleExpose() {
    setExposing(true);
    setTimeout(() => {
      const url = renderXray(projection, params);
      setXrayImageUrl(url);
      setExposing(false);
      setScreen(4);
    }, 1800);
  }

  function handleRestart() {
    setScreen(1);
    setPatient(DEFAULT_PATIENT);
    setProjectionId(null);
    setParams(DEFAULT_PARAMS);
    setXrayImageUrl(null);
    setScores(null);
  }

  function handleRestartSame() {
    setParams(DEFAULT_PARAMS);
    setXrayImageUrl(null);
    setScores(null);
    setScreen(2);
  }

  switch (screen) {
    case 1:
      return (
        <Screen1_PatientForm
          patient={patient} setPatient={setPatient}
          projection={projectionId} setProjection={setProjectionId}
          onNext={() => goTo(2)}
        />
      );
    case 2:
      return (
        <Screen2_Room3D
          projection={projection} patient={patient}
          onBack={() => goTo(1)}
          onNext={() => goTo(3)}
        />
      );
    case 3:
      return (
        <Screen3_Parameters
          projection={projection} patient={patient}
          params={params} setParams={setParams}
          onBack={() => goTo(2)}
          onExpose={handleExpose}
          exposing={exposing}
        />
      );
    case 4:
      return (
        <Screen4_ImageView
          projection={projection} patient={patient}
          params={params}
          xrayImageUrl={xrayImageUrl} setXrayImageUrl={setXrayImageUrl}
          onBack={() => goTo(3)}
          onNext={() => goTo(5)}
        />
      );
    case 5:
      return (
        <Screen5_Evaluation
          projection={projection} patient={patient}
          params={params}
          xrayImageUrl={xrayImageUrl}
          scores={scores} setScores={setScores}
          onBack={() => goTo(4)}
          onNext={() => goTo(6)}
          onRestart={handleRestart}
        />
      );
    case 6:
      return (
        <Screen6_Report
          projection={projection} patient={patient}
          params={params}
          xrayImageUrl={xrayImageUrl}
          scores={scores}
          onRestart={handleRestart}
          onRestartSame={handleRestartSame}
        />
      );
    default:
      return null;
  }
}
