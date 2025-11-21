import { useState, useEffect } from 'react'

import './App.css'
import YieldMap from "./components/YieldMap.jsx";
import BarChart from "./components/BarChart.jsx";
import LineChart from "./components/LineChart.jsx";
import ShapBarChart from "./components/ShapBarChart";

function App() {
  //const [count, setCount] = useState(0)
  // global state shared by all visualizations
  const [selectedCrop, setSelectedCrop] = useState("maize");
  const [selectedYear, setSelectedYear] = useState(2010);
  const [allCountries, setAllCountries] = useState([]);
  const [selectedCountries, setSelectedCountries] = useState(["USA","China","Brazil"]);
  const [barLimit, setBarLimit] = useState(5);
  // Toggle dropdown
const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
const [selectedModel, setSelectedModel] = useState("LSTM");

const cardStyle = {
    background: "white",
    borderRadius: "12px",
    padding: "20px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    marginBottom: "25px",
    border: "2px solid black"
  };

  useEffect(() => {
  async function loadCountries() {
    const res = await fetch("http://localhost:8000/api/get_countries");
    const data = await res.json();
    setAllCountries(data);
  }
  loadCountries();
}, []);

useEffect(() => {
    function close(e) {
      if (!document.getElementById("country-box")?.contains(e.target)) {
        setCountryDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);



// Close dropdown on outside click
useEffect(() => {
  function close(e) {
    if (!document.getElementById("country-box")?.contains(e.target)) {
      setCountryDropdownOpen(false);
    }
  }
  document.addEventListener("mousedown", close);
  return () => document.removeEventListener("mousedown", close);
}, []);

  return (
    <div className="container">
      <h1 className="dashboard-title">Global Crop Production Dashboard</h1>
      <p className="dashboard-subtitle">
        Explore crop production data across countries and years with climate indicators
      </p>

      {/* ------------------ CARD: FILTER CONTROLS ------------------ */}
      <div
        style={{
          background: "white",
          borderRadius: "20px",
          padding: "25px",
          boxShadow: "0 0 10px rgba(0,0,0,0.05)",
          marginBottom: "30px",
          border: "2px solid black"
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "40px",
            flexWrap: "wrap",
          }}
        >
          {/* ----------- Left: Crop Selector ---------- */}
          <div style={{ flex: 1, minWidth: "250px" }}>
            <label
              style={{
                fontWeight: 600,
                fontSize: "14px",
                color: "#333",
                display: "block",
                marginBottom: "6px",
                textAlign: "left",
              }}
            >
              Select Crop
            </label>
            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              style={{
                width: "100%",
                padding: "12px",
                fontWeight: 400,
                color: "#333",
                borderRadius: "10px",
                border: "1px solid #e5e5e5",
                background: "#f5f5f7",
                fontSize: "14px",
              }}
            >
              <option value="maize">Maize</option>
              <option value="rice">Rice</option>
              <option value="soybean">Soybean</option>
              <option value="wheat">Wheat</option>
            </select>
          </div>

          {/* ----------- Middle: Year Slider ---------- */}
          <div style={{ flex: 1.5, minWidth: "300px" }}>
            <label
              style={{
                color: "#333",
                fontWeight: 600,
                fontSize: "14px",
                display: "block",
                marginBottom: "6px",
                textAlign: "left",
              }}
            >
              Year: {selectedYear}
            </label>

            <input
              type="range"
              min="2010"
              max="2030"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              style={{
                width: "100%",
                accentColor: "#000013",
                height: "8px",
                borderRadius: "8px",
                background:
                  "linear-gradient(to right, #000013, #111, #333, #555, #888)",
              }}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "12px",
                color: "#777",
                marginTop: "4px",
              }}
            >
              <span>2010</span>
              <span>2030</span>
            </div>
          </div>
          
          {/* ----------- Top N Countries Dropdown ---------- */}
          <div style={{ flex: 0.8, minWidth: "180px" }}>
            <label
              style={{
                fontWeight: 600,
                fontSize: "14px",
                color: "#333",
                display: "block",
                marginBottom: "6px",
                textAlign: "left",
              }}
            >
              Top N Countries
            </label>
            <select
              value={barLimit}
              onChange={(e) => setBarLimit(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "12px",
                fontWeight: 400,
                color: "#333",
                borderRadius: "10px",
                border: "1px solid #e5e5e5",
                background: "#f5f5f7",
                fontSize: "14px",
              }}
            >
              <option value={5}>Top 5</option>
              <option value={6}>Top 6</option>
              <option value={7}>Top 7</option>
              <option value={8}>Top 8</option>
              <option value={9}>Top 9</option>
              <option value={10}>Top 10</option>
            </select>
          </div>

          {/* ----------- Model Selector ---------- */}
          <div style={{ flex: 0.8, minWidth: "180px" }}>
            <label
              style={{
                fontWeight: 600,
                fontSize: "14px",
                color: "#333",
                display: "block",
                marginBottom: "6px",
                textAlign: "left",
              }}
            >
              Model
            </label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              style={{
                width: "100%",
                padding: "12px",
                fontWeight: 400,
                color: "#333",
                borderRadius: "10px",
                border: "1px solid #e5e5e5",
                background: "#f5f5f7",
                fontSize: "14px",
              }}
            >
              <option value="LSTM">LSTM</option>
              <option value="LinearRegression">LinearRegression</option>
              <option value="RandomForest">RandomForest</option>
              <option value="LightGBM">LightGBM</option>
              <option value="CatBoost">CatBoost</option>
              <option value="XGB">XGB</option>
            </select>
          </div>
        </div>
      </div>

      {/* ------------------ CARD: MAP ------------------ */}
      <div style={cardStyle}>
        <p style={{ textAlign: "left", marginBottom: "1px", color: "#333", fontWeight: 600 }}>
          Global Crop Production Map
        </p>
        <p style={{ textAlign: "left", color: "#3d3d3dff", textTransform: "capitalize" }}>
          {selectedCrop} production in {selectedYear} (colored by climate variable). Click countries to select/deselect for trend chart.
        </p>
        {/* Center the map */}
        <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
          <YieldMap crop={selectedCrop} year={selectedYear} model={selectedModel} />
        </div>
      </div>

      {/* ------------------ CARD: CHARTS ROW ------------------ */}
      <div style={{ display: "flex", gap: "25px", flexWrap: "wrap" }}>
        {/* Bar Chart Card */}
        <div style={{ ...cardStyle, flex: 1, minWidth: "450px" }}>
          <p style={{ textAlign: "left", marginBottom: "1px", color: "#333", fontWeight: 600 }}>
            Top 5 Countries by Total Yield
          </p>
          <p style={{ textAlign: "left", color: "#3d3d3dff", textTransform: "capitalize" }}>
            {selectedCrop} production in {selectedYear}
          </p>
          <BarChart crop={selectedCrop} year={selectedYear} limit={barLimit} model={selectedModel} />
        </div>

        {/* Line Chart Card */}
        <div style={{ ...cardStyle, flex: 1, minWidth: "450px" }}>
          {/* ------- Header Title ------- */}
          <p
            style={{
              textAlign: "left",
              marginBottom: "10px",
              color: "#333",
              fontWeight: 600,
            }}
          >
            Historical Trends
          </p>

          {/* ------- Dropdown Row ------- */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "10px",
              gap: "8px",
            }}
          >
            <select
              value=""
              onChange={(e) => {
                if (!selectedCountries.includes(e.target.value)) {
                  setSelectedCountries([...selectedCountries, e.target.value]);
                }
              }}
              style={{
                flex: 1,
                padding: "12px",
                borderRadius: "10px",
                border: "1px solid #ddd",
                background: "#f5f5f7",
                fontSize: "14px",
                color: "#444",
              }}
            >
              <option value="">Select a country to add</option>
              {allCountries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Clear All button */}
            <button
              onClick={() => setSelectedCountries([])}
              style={{
                padding: "10px 16px",
                borderRadius: "8px",
                border: "1px solid #ddd",
                background: "white",
                color: "#444",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Clear All
            </button>
          </div>

          {/* ------- Selected Country Pills ------- */}
          <div style={{ marginBottom: "8px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {selectedCountries.map((country) => (
              <div
                key={country}
                style={{
                  background: "#eef2ff",
                  color: "#333",
                  padding: "6px 12px",
                  borderRadius: "20px",
                  display: "flex",
                  alignItems: "center",
                  fontSize: "14px",
                }}
              >
                {country}
                <span
                  onClick={() => setSelectedCountries(selectedCountries.filter((c) => c !== country))}
                  style={{ marginLeft: "10px", cursor: "pointer", fontWeight: "bold" }}
                >
                  ✕
                </span>
              </div>
            ))}
          </div>

          {/* ------- Line Chart ------- */}
          <LineChart crop={selectedCrop} countries={selectedCountries} model={selectedModel}/>
        </div>
      </div>
      {/* ------------------ CARD: FEATURE IMPORTANCE ------------------ */}
        <div style={{ ...cardStyle, marginTop: "25px" }}>
          <p style={{ textAlign: "left", marginBottom: "1px", color: "#333", fontWeight: 600 }}>
            Top 5 Most Important Features
          </p>
          <p style={{ textAlign: "left", color: "#3d3d3dff" }}>
            Based on SHAP values for model: {selectedModel}, crop: {selectedCrop}
          </p>

          <ShapBarChart crop={selectedCrop} model={selectedModel} />
        </div>
    </div>
  
  )
}

export default App
