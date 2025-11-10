import React, { useState, useEffect } from 'react';
import './App.css';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAXHnvNZkb00PXbG5JidbD4PbRgf7l6Lgg",
  authDomain: "v2v-communication-d46c6.firebaseapp.com",
  databaseURL: "https://v2v-communication-d46c6-default-rtdb.firebaseio.com",
  projectId: "v2v-communication-d46c6",
  storageBucket: "v2v-communication-d46c6.firebasestorage.app",
  messagingSenderId: "536888356116",
  appId: "1:536888356116:web:983424cdcaf8efdd4e2601",
  measurementId: "G-H0YN6PE3S1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

function VehicleMonitor() {
  const [vehicleData, setVehicleData] = useState({
    Accident: 0,
    Engine: 0,
    Eyes: 0,
    Seat_Belt: 0,
    Smoke_Gas: 0
  });

  const [alerts, setAlerts] = useState([]);

  const [waveformData, setWaveformData] = useState({
    accident: [],
    engine: [],
    eyes: [],
    seatBelt: [],
    smokeGas: [],
    labels: []
  });

  useEffect(() => {
    // Listen for Vehicle_Monitoring data changes
    const monitorRef = ref(database, 'Vehicle_Monitoring');
    
    const unsubscribe = onValue(monitorRef, (snapshot) => {
      const data = snapshot.val() || {};
      console.log('Firebase Data:', data);

      const newData = {
        Accident: parseInt(data.Accident) || 0,
        Engine: parseInt(data.Engine) || 0,
        Eyes: parseInt(data.Eyes) || 0,
        Seat_Belt: parseInt(data.Seat_Belt) || 0,
        Smoke_Gas: parseInt(data.Smoke_Gas) || 0
      };

      // Check for alerts (when value changes to 1)
      Object.keys(newData).forEach(key => {
        // For Seat_Belt, alert when it's 1 (unbuckled/inactive)
        // For others (except Engine), alert when value is 1
        if (key !== 'Engine') {
          if (newData[key] === 1 && vehicleData[key] === 0) {
            addAlert(key);
          }
        }
      });

      setVehicleData(newData);
      updateWaveformData(newData);
    });

    return () => unsubscribe();
  }, [vehicleData]);

  const updateWaveformData = (data) => {
    const time = new Date().toLocaleTimeString();
    
    setWaveformData(prev => {
      const maxPoints = 20;
      const newLabels = [...prev.labels, time].slice(-maxPoints);
      const newAccident = [...prev.accident, data.Accident].slice(-maxPoints);
      const newEngine = [...prev.engine, data.Engine].slice(-maxPoints);
      const newEyes = [...prev.eyes, data.Eyes].slice(-maxPoints);
      const newSeatBelt = [...prev.seatBelt, data.Seat_Belt].slice(-maxPoints);
      const newSmokeGas = [...prev.smokeGas, data.Smoke_Gas].slice(-maxPoints);
      
      return {
        labels: newLabels,
        accident: newAccident,
        engine: newEngine,
        eyes: newEyes,
        seatBelt: newSeatBelt,
        smokeGas: newSmokeGas
      };
    });
  };

  const addAlert = (sensor) => {
    const alertMessages = {
      Accident: '⚠️ Accident Detected!',
      Eyes: '👁️ Driver Eyes Alert!',
      Seat_Belt: '🔒 Seat Belt Warning!',
      Smoke_Gas: '💨 Smoke/Gas Detected!'
    };

    const newAlert = {
      id: Date.now(),
      message: alertMessages[sensor] || `${sensor} Alert!`,
      sensor: sensor
    };

    setAlerts(prev => [...prev, newAlert]);
  };

  const closeAlert = (id) => {
    setAlerts(prev => prev.filter(alert => alert.id !== id));
  };

  const toggleEngine = async () => {
    const newEngineValue = vehicleData.Engine === 1 ? 0 : 1;
    const engineRef = ref(database, 'Vehicle_Monitoring/Engine');
    
    try {
      await set(engineRef, newEngineValue);
      console.log('Engine updated to:', newEngineValue);
    } catch (error) {
      console.error('Error updating engine:', error);
    }
  };

  const getStatusText = (value, isSeatBelt = false) => {
    if (isSeatBelt) {
      // Reverse logic for seat belt: 0 = Active (buckled), 1 = Inactive (unbuckled)
      return value === 0 ? 'Active' : 'Inactive';
    }
    return value === 1 ? 'Active' : 'Inactive';
  };

  const getStatusClass = (value, isSeatBelt = false) => {
    if (isSeatBelt) {
      // Reverse logic for seat belt
      return value === 0 ? 'status-active' : 'status-inactive';
    }
    return value === 1 ? 'status-active' : 'status-inactive';
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          font: {
            size: 14,
            weight: 'bold'
          },
          padding: 15,
          usePointStyle: true,
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        padding: 12,
        titleFont: {
          size: 14,
          weight: 'bold'
        },
        bodyFont: {
          size: 13
        },
        cornerRadius: 8,
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 1.5,
        ticks: {
          stepSize: 1,
          font: {
            size: 12,
            weight: '600'
          }
        },
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
          drawBorder: false,
        }
      },
      x: {
        ticks: {
          maxTicksLimit: 8,
          font: {
            size: 11
          }
        },
        grid: {
          display: false,
        }
      }
    },
    animation: {
      duration: 500,
    },
  };

  const createChartData = (data, label, color) => ({
    labels: waveformData.labels,
    datasets: [
      {
        label: label,
        data: data,
        borderColor: color,
        backgroundColor: `${color}30`,
        tension: 0.4,
        fill: true,
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: color,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointHoverBackgroundColor: color,
        pointHoverBorderColor: '#fff',
        pointHoverBorderWidth: 3,
      },
    ],
  });

  return (
    <div className="vehicle-monitor-container">
      {/* Alert Messages */}
      <div className="alerts-container">
        {alerts.map(alert => (
          <div key={alert.id} className="alert-box">
            <span className="alert-message">{alert.message}</span>
            <button className="alert-close" onClick={() => closeAlert(alert.id)}>
              ✕
            </button>
          </div>
        ))}
      </div>

      <header className="vehicle-header">
        <h1>🚗 Vehicle Monitoring System</h1>
        <div className="system-status">
          <span className="status-dot active"></span>
          <span>System Active</span>
        </div>
      </header>

      <main className="vehicle-main">
        <h2>Live Vehicle Data</h2>

        <div className="data-section">
          <div className="vehicle-cards">
            
            {/* Accident Card */}
            <div className={`vehicle-card accident-card ${vehicleData.Accident === 1 ? 'alert-active' : ''}`}>
              <div className="card-header">
                <span className="card-icon">⚠️</span>
                <h3>Accident Detection</h3>
              </div>
              <div className={`card-status ${getStatusClass(vehicleData.Accident)}`}>
                {getStatusText(vehicleData.Accident)}
              </div>
              <div className="card-subtitle">Status: {vehicleData.Accident}</div>
            </div>

            {/* Engine Card with Toggle */}
            <div className="vehicle-card engine-card">
              <div className="card-header">
                <span className="card-icon">🔧</span>
                <h3>Engine Control</h3>
              </div>
              <div className={`card-status ${getStatusClass(vehicleData.Engine)}`}>
                {vehicleData.Engine === 1 ? 'ON' : 'OFF'}
              </div>
              <button 
                className={`engine-toggle-btn ${vehicleData.Engine === 1 ? 'btn-on' : 'btn-off'}`}
                onClick={toggleEngine}
              >
                {vehicleData.Engine === 1 ? 'Turn OFF' : 'Turn ON'}
              </button>
            </div>

            {/* Eyes Card */}
            <div className={`vehicle-card eyes-card ${vehicleData.Eyes === 1 ? 'alert-active' : ''}`}>
              <div className="card-header">
                <span className="card-icon">👁️</span>
                <h3>Driver Eyes</h3>
              </div>
              <div className={`card-status ${getStatusClass(vehicleData.Eyes)}`}>
                {getStatusText(vehicleData.Eyes)}
              </div>
              <div className="card-subtitle">Status: {vehicleData.Eyes}</div>
            </div>

            {/* Seat Belt Card - REVERSED LOGIC */}
            <div className={`vehicle-card seatbelt-card ${vehicleData.Seat_Belt === 1 ? 'alert-active' : ''}`}>
              <div className="card-header">
                <span className="card-icon">🔒</span>
                <h3>Seat Belt</h3>
              </div>
              <div className={`card-status ${getStatusClass(vehicleData.Seat_Belt, true)}`}>
                {getStatusText(vehicleData.Seat_Belt, true)}
              </div>
              <div className="card-subtitle">Status: {vehicleData.Seat_Belt}</div>
            </div>

            {/* Smoke/Gas Card */}
            <div className={`vehicle-card smoke-card ${vehicleData.Smoke_Gas === 1 ? 'alert-active' : ''}`}>
              <div className="card-header">
                <span className="card-icon">�</span>
                <h3>Smoke/Gas Detection</h3>
              </div>
              <div className={`card-status ${getStatusClass(vehicleData.Smoke_Gas)}`}>
                {getStatusText(vehicleData.Smoke_Gas)}
              </div>
              <div className="card-subtitle">Status: {vehicleData.Smoke_Gas}</div>
            </div>

          </div>
        </div>

        {/* Separate Graphs Section */}
        <h2 style={{ marginTop: '50px' }}>Real-Time Waveform Monitoring</h2>
        
        <div className="graphs-section">
          
          {/* Accident Graph */}
          <div className="graph-card accident-graph">
            <div className="graph-header">
              <span className="graph-icon">⚠️</span>
              <h3>Accident Detection Waveform</h3>
            </div>
            <div className="graph-chart">
              <Line data={createChartData(waveformData.accident, 'Accident', '#ff5252')} options={chartOptions} />
            </div>
          </div>

          {/* Engine Graph */}
          <div className="graph-card engine-graph">
            <div className="graph-header">
              <span className="graph-icon">🔧</span>
              <h3>Engine Status Waveform</h3>
            </div>
            <div className="graph-chart">
              <Line data={createChartData(waveformData.engine, 'Engine', '#FF9800')} options={chartOptions} />
            </div>
          </div>

          {/* Eyes Graph */}
          <div className="graph-card eyes-graph">
            <div className="graph-header">
              <span className="graph-icon">�️</span>
              <h3>Driver Eyes Waveform</h3>
            </div>
            <div className="graph-chart">
              <Line data={createChartData(waveformData.eyes, 'Eyes', '#2196F3')} options={chartOptions} />
            </div>
          </div>

          {/* Seat Belt Graph */}
          <div className="graph-card seatbelt-graph">
            <div className="graph-header">
              <span className="graph-icon">🔒</span>
              <h3>Seat Belt Waveform</h3>
            </div>
            <div className="graph-chart">
              <Line data={createChartData(waveformData.seatBelt, 'Seat Belt', '#4CAF50')} options={chartOptions} />
            </div>
          </div>

          {/* Smoke/Gas Graph */}
          <div className="graph-card smoke-graph">
            <div className="graph-header">
              <span className="graph-icon">💨</span>
              <h3>Smoke/Gas Detection Waveform</h3>
            </div>
            <div className="graph-chart">
              <Line data={createChartData(waveformData.smokeGas, 'Smoke/Gas', '#9C27B0')} options={chartOptions} />
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

export default VehicleMonitor;
