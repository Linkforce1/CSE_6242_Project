import { useState, useEffect } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import YieldMap from "./components/YieldMap.jsx";
import BarChart from "./components/BarChart.jsx";
import LineChart from "./components/LineChart.jsx";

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

  useEffect(() => {
  async function loadCountries() {
    const res = await fetch("http://localhost:8000/api/get_countries");
    const data = await res.json();
    setAllCountries(data);
  }
  loadCountries();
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
    <div style={{ padding: "20px" }}>
      <h1 style={{ textAlign: "center" }}>Global Crop Yields (2010–2029)</h1>
            {/* Controls for crop + year at the very top */}
      <div style={{ display: "flex", gap: "20px", justifyContent: "center", marginBottom: "20px" }}>

        {/* Crop dropdown */}
        <div>
          <label>Crop: </label>
          <select
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value)}
          >
            <option value="maize">Maize</option>
            <option value="rice">Rice</option>
            <option value="soybean">Soybean</option>
            <option value="wheat">Wheat</option>
          </select>
        </div>

        {/* Year slider */}
        <div>
          <label>Year: {selectedYear}</label>
          <input
            type="range"
            min="2010"
            max="2030"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            style={{ width: "200px" }}
          />
        </div>
        {/* Top N Countries Dropdown*/}
            <label>Top N Countries: </label>
            <select
              value={barLimit}
              onChange={(e) => setBarLimit(Number(e.target.value))}
            >
              <option value={5}>Top 5</option>
              <option value={6}>Top 6</option>
              <option value={7}>Top 7</option>
              <option value={8}>Top 8</option>
              <option value={9}>Top 9</option>
              <option value={10}>Top 10</option>
            </select>
          </div>
          <div>
            <label>Model: </label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
            >
              <option value="LSTM">LSTM</option>
              <option value="LinearRegression">LinearRegression</option>
              <option value="RandomForest">RandomForest</option>
              <option value="LightGBM">LightGBM</option>
              <option value="CatBoost">CatBoost</option>
              <option value="XGB">XGB</option>
            </select>
          </div>
        <div id="country-box" style={{ position: "relative" }}>
           <label style={{ marginRight: "6px" }}>Countries:</label>
          <div
            onClick={() => setCountryDropdownOpen(!countryDropdownOpen)}
            style={{
              padding: "6px 10px",
              border: "1px solid #ccc",
              borderRadius: "6px",
              cursor: "pointer",
              background: "white",
              width: "220px",
            }}
          >
            {selectedCountries.length === 0
              ? "Select countries"
              : selectedCountries.join(", ")}
          </div>

          {countryDropdownOpen && (
            <div
              style={{
                position: "absolute",
                top: "40px",
                left: 0,
                width: "220px",
                maxHeight: "180px",
                overflowY: "auto",
                background: "white",
                border: "1px solid #ccc",
                borderRadius: "6px",
                padding: "4px",
                zIndex: 50,
              }}
            >
              {allCountries.map((country) => (
                <label
                  key={country}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "4px 6px",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedCountries.includes(country)}
                    onChange={() => {
                      if (selectedCountries.includes(country)) {
                        setSelectedCountries(
                          selectedCountries.filter((c) => c !== country)
                        );
                      } else {
                        setSelectedCountries([...selectedCountries, country]);
                      }
                    }}
                    style={{ marginRight: "8px" }}
                  />
                  {country}
                </label>
              ))}
            </div>
          )}
        </div>

      {/* Main map visual (full width) */}
      <YieldMap
        crop={selectedCrop}
        year={selectedYear}
        model={selectedModel}
      />
      {/* Row of charts under the map */}
      <div
        style={{
          display: "flex",
          gap: "20px",
          marginTop: "40px",
          alignItems: "flex-start",
        }}
      >
        {/* LEFT = Bar chart */}
        <div style={{ flex: 1 }}>
          <h2 style={{ textAlign: "center" }}>
            Top Countries — {selectedCrop} ({selectedYear})
          </h2>
          <BarChart crop={selectedCrop} year={selectedYear} limit={barLimit} model={selectedModel}/>
        </div>

        {/* RIGHT = Line chart */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <h2 style={{ textAlign: "center", width: "100%" }}>
            Production Over Time — {selectedCountries.join(", ")}
          </h2>
          <LineChart
            crop={selectedCrop}
            countries={selectedCountries}
            model={selectedModel}
          />
        </div>
      </div>
    </div>
   /*<div>
      <h1 style={{ textAlign: "center" }}>Global Crop Yields (2010–2030)</h1>
      <YieldMap />
    </div>*/
   /* <>
      <div>
        <a href="https://vite.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div>
      <h1>Vite + React</h1>
      <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>
        <p>
          Edit <code>src/App.jsx</code> and save to test HMR
        </p>
      </div>
      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p>
    </>*/
  )
}

export default App
