import * as d3 from "d3";
import { useEffect, useRef, useState } from "react";
import { geoRobinson } from "d3-geo-projection";

export default function YieldMap({crop, year, model}) {
  const svgRef = useRef();
  //const [year, setYear] = useState(2010);
  //const [crop, setCrop] = useState("maize");
  const [allPointData, setAllPointData] = useState([]);
  const [pointData, setPointData] = useState([]);

// -------------------------------
  // 1. Fetch ALL historical points once
  // -------------------------------
  useEffect(() => {
  async function fetchAll() {
    try {
      const res = await fetch("http://localhost:8000/api/yield_points_all"); 
      // <-- NEW endpoint that returns ALL crop+year yield points
      const data = await res.json();

      console.log("Fetched ALL data:", data.length);
      setAllPointData(data);
    } catch (err) {
      console.error("Error fetching all points:", err);
    }
  }

  fetchAll();
}, []);

// -------------------------------
// Fetch ALL prediction results for selected crop+model
// -------------------------------
const [allPredictions, setAllPredictions] = useState([]);
useEffect(() => {
  async function fetchPred() {
    try {
      const url = `http://localhost:8000/api/model_results?crop=${crop}&model=${model}`;
      const res = await fetch(url);
      const data = await res.json();
      console.log("Fetched ALL predictions:", data.length);
      setAllPredictions(data);
    } catch (err) {
      console.error("Error fetching predictions:", err);
    }
  }
  fetchPred();
}, [crop, model]);


//Filtering
useEffect(() => {
  if (year >= 2021) {
    // Future  use model predictions
    const pred = allPredictions.filter(
      (d) => d.crop === crop && d.year === year
    );

    console.log(`Filtered ${pred.length} prediction points`);
    setPointData(
      pred.map((p) => ({
        lat: p.lat,
        lon: p.lon,
        yield: p.prediction // <-- NOTE: unified field
      }))
    );
  } else {
    // Historical years → use actual data
    const hist = allPointData.filter(
      (d) => d.crop === crop && d.year === year
    );

    setPointData(hist);
  }
}, [crop, year, allPointData, allPredictions]);



const width = 960;
const height = 500;
const baseProjection = geoRobinson()
  .scale(172)
  .translate([width / 2.3, height / 1.6]);

  // -------------------------------
// 3. Draw static basemap
// -------------------------------
useEffect(() => {

  //const width = 960;
  //const height = 500;
  const svg = d3.select(svgRef.current);
  const projection = baseProjection
  const path = d3.geoPath().projection(projection);
  // Load GEOJSON 
  d3.json("/data/world_countries.json").then((geoData) => {
    svg
      .append("g")
      .attr("class", "map-layer")
      .selectAll("path")
      .data(geoData.features)
      .join("path")
      .attr("d", path)
      .attr("fill", "#f3f4f6")
      .attr("stroke", "#6b7280")
      .attr("stroke-width", 0.7)
      .attr("shape-rendering", "crispEdges");  ;

    // Create layer for dynamic points
    svg.append("g").attr("class", "points-layer");
  });
}, []); 

// -------------------------------
  // 4. Draw rectangle-based heatmap
  // -------------------------------
useEffect(() => {
  if (!pointData || pointData.length === 0) return;

  const svg = d3.select(svgRef.current);
    // Add Gaussian blur filter
  svg.append("defs")
    .append("filter")
    .attr("id", "blur-filter")
    .append("feGaussianBlur")
    .attr("stdDeviation", 2);   // adjust for more/less blur
  const pointsLayer = svg.select(".points-layer");
  const projection = baseProjection;
  // Build color scale
  const yields = pointData.map((d) => d.yield).filter((y) => y > 0);

  const lower = d3.quantile(yields, 0.01);
  const upper = d3.quantile(yields, 1);

  const color = d3.scaleSequentialLog()
    .domain([lower, upper])
    .interpolator(d3.interpolateYlGn);

  // Update rectangles only
  pointsLayer
  .selectAll("rect")
  .data(pointData)
  .join("rect")
  .attr("x", (d) => projection([d.lon - 1, d.lat + 1])[0])   // top-left corner
  .attr("y", (d) => projection([d.lon - 1, d.lat + 1])[1])
  .attr("width", (d) => {
    const [x1, y1] = projection([d.lon - 1, d.lat + 1]);
    const [x2, y2] = projection([d.lon + 1, d.lat - 1]);
    return Math.abs(x2 - x1);
  })
  .attr("height", (d) => {
    const [x1, y1] = projection([d.lon - 1, d.lat + 1]);
    const [x2, y2] = projection([d.lon + 1, d.lat - 1]);
    return Math.abs(y2 - y1);
  })
  .attr("fill", (d) => color(d.yield))
  .attr("opacity", 0.75)
  .attr("filter", "url(#blur-filter)");

  pointsLayer.raise();

}, [pointData, crop, year]);


  return (
    <svg ref={svgRef} width={960} height={500}></svg>
    /*<div style={{ textAlign: "center" }}>
      <div style={{ marginBottom: "10px" }}>
        <label>
          Crop:
          <select value={crop} onChange={(e) => setCrop(e.target.value)}>
            <option value="maize">Maize</option>
            <option value="wheat">Wheat</option>
            <option value="rice">Rice</option>
            <option value="soybean">Soybean</option>
          </select>
        </label>
        <label style={{ marginLeft: "20px" }}>
          Year:
          <input
            type="range"
            min="2010"
            max="2030"
            value={year}
            onChange={(e) => setYear(+e.target.value)}
          />
          <span>{year}</span>
        </label>
      </div>
      <svg ref={svgRef} width={960} height={500}></svg>
    </div>*/
  );
}

// useEffect(() => {
//   async function fetchPoints() {
//     try {
//       const url = `http://localhost:8000/api/yield_points?crop=${crop}&year=${year}`;
//       console.log("Fetching:", url);

//       const res = await fetch(url);
//       const data = await res.json();

//       console.log("Received pointData:", data);
//       console.log("Number of points:", data.length);

//       setPointData(data);
//     } catch (err) {
//       console.error("Error fetching point data:", err);
//     }
//   }

//   fetchPoints();
// }, [crop, year]);

// useEffect(() => {
//   const width = 960;
//   const height = 500;
//   const svg = d3.select(svgRef.current);
//   svg.selectAll("*").remove();

//   const projection = d3
//     .geoNaturalEarth1()
//     .scale(160)
//     .translate([width / 2, height / 1.8]);

//   const path = d3.geoPath().projection(projection);
//   // -----------------------------
//   // 1. LOAD WORLD MAP (GEOJSON)
//   // -----------------------------
//   d3.json("/data/world_countries.json").then((geoData) => {
//     // Draw simple, light-grey countries
//     svg
//       .selectAll(".country")
//       .data(geoData.features)
//       .join("path")
//       .attr("class", "country")
//       .attr("d", path)
//       .attr("fill", "#e5e7eb") // light grey
//       .attr("stroke", "black")
//       .attr("stroke-width", 0.7);

//     // ---------------------------------------
//     // 2. POINT-BASED COLOR SCALE (lat/lon)
//     // ---------------------------------------
//     const pointValues = pointData.map((d) => d.yield).filter((y) => y > 0);
//     console.log("pointValues",pointValues)
//     if (pointValues.length === 0) return;

//     const lower = d3.quantile(pointValues, 0.02);
//     const upper = d3.quantile(pointValues, 0.98);

//     const color = d3.scaleSequentialLog()
//       .domain([lower, upper])
//       .interpolator(d3.interpolateYlOrRd);

//     // -----------------------------
//     // 3. DRAW LAT/LON YIELD POINTS
//     // -----------------------------
//     svg
//       .selectAll(".yield-point")
//       .data(pointData)
//       .join("circle")
//       .attr("class", "yield-point")
//       .attr("cx", (d) => projection([d.lon, d.lat])[0])
//       .attr("cy", (d) => projection([d.lon, d.lat])[1])
//       .attr("r", 1.5)
//       .attr("fill", (d) => color(d.yield))
//       .attr("opacity", 0.7);
//   });
// }, [year, crop, pointData]);

    // Load both geo and yield data
    /*Promise.all([
      d3.json("/data/world_countries.json"),
      d3.csv("/data/country_crop_yield_aggregation.csv", d3.autoType),
    ]).then(([geoData, yieldData]) => {
      // Filter yield data for selected crop + year
      const filtered = yieldData.filter(
        (d) => d.crop === crop && d.year === year
      );
      console.log("Filtered data",filtered)

      // Create lookup for yield by country code
      const yieldMap = new Map(filtered.map((d) => [d.iso_a3, d.yield]));

     // Compute quantile scale based on yield values
    const yieldValues = filtered.map(d => d.yield).filter(y => y != null && y > 0);
    console.log("Yield range:", d3.min(yieldValues), d3.max(yieldValues));
    console.log("Yield values:",yieldValues)
    const quantiles = [0.25, 0.5, 0.75, 0.9, 0.99].map(q => d3.quantile(yieldValues, q));
    console.log("Quantiles:", quantiles);

      // Optionally clip extreme outliers (top 2%)
      const lower = d3.quantile(yieldValues, 0.02);
      const upper = d3.quantile(yieldValues, 0.98);
      console.log("99th percentile",d3.quantile(yieldValues,0.99))
      console.log("95th percentile",d3.quantile(yieldValues,0.95))

    const color = d3.scaleSequentialLog()
    .domain([lower,upper]) 
    .interpolator(d3.interpolateYlOrRd);

      svg
        .selectAll(".country")
        .data(geoData.features)
        .join("path")
        .attr("class", "country")
        .attr("d", path)
        .attr("fill", (d) => {
          const val = yieldMap.get(d.properties.ISO_A3);
          return val != null ? color(val) : "#e5e7eb";
        })
        .attr("stroke", "black")
        .attr("stroke-width", 0.8)
        .on("mouseover", function (event, d) {
          const val = yieldMap.get(d.properties.ISO_A3);
          d3.select(this).attr("stroke-width", 1.5);
          svg
            .append("text")
            .attr("id", "tooltip")
            .attr("x", 10)
            .attr("y", 25)
            .text(`${d.properties.ADMIN}: ${val ? val.toFixed(2) : "N/A"}`)
            .attr("font-size", 14);
        })
        .on("mouseout", function () {
          d3.select(this).attr("stroke-width", 0.5);
          svg.select("#tooltip").remove();
        });

      // Add color legend
      const legendWidth = 200;
      const legendHeight = 10;

      const defs = svg.append("defs");
      const linearGradient = defs
        .append("linearGradient")
        .attr("id", "legend-gradient");

      linearGradient
        .selectAll("stop")
        .data(
          d3.ticks(0, 1, 10).map((t) => ({
            offset: `${t * 100}%`,
            color: color(color.domain()[0] + t * (color.domain()[1] - color.domain()[0])),
          }))
        )
        .join("stop")
        .attr("offset", (d) => d.offset)
        .attr("stop-color", (d) => d.color);

      svg
        .append("rect")
        .attr("x", 20)
        .attr("y", height - 30)
        .attr("width", legendWidth)
        .attr("height", legendHeight)
        .style("fill", "url(#legend-gradient)");

      svg
        .append("text")
        .attr("x", 20)
        .attr("y", height - 35)
        .attr("font-size", 12)
        .text(`Yield (${crop}, ${year})`);
    });
  }, [year, crop]);*/

