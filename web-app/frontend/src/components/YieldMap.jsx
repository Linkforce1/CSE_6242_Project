import * as d3 from "d3";
import { useEffect, useRef, useState } from "react";
import { geoRobinson } from "d3-geo-projection";

export default function YieldMap({crop, year, model}) {
  const svgRef = useRef();
  const canvasRef = useRef();
  const [allPointData, setAllPointData] = useState([]);
  const [pointData, setPointData] = useState([]);

// -------------------------------
  // 1. Fetch ALL historical points once
  // -------------------------------
  useEffect(() => {
  async function fetchAll() {
    try {
      //const res = await fetch("http://localhost:8000/api/yield_points_all"); 
      // <-- NEW endpoint that returns ALL crop+year yield points
      //const data = await res.json();
      const data = await fetch("/data/yield_points_all.json").then(res => res.json());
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

  const projection = baseProjection
  // -------------------------------
// 3. Draw static basemap
// -------------------------------
useEffect(() => {

  //const width = 960;
  //const height = 500;
  const svg = d3.select(svgRef.current);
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
      .attr("fill", "none")
      .attr("stroke", "#171717ff")
      .attr("stroke-width", 0.7);

    const defs = svg.append("defs");

    // Create a clipping path
    defs.append("clipPath")
      .attr("id", "map-clip")
      .selectAll("path")
      .data(geoData.features)
      .join("path")
      .attr("d", path);
      /*.attr("fill", "#f3f4f6")
      .attr("stroke", "#6b7280")
      .attr("stroke-width", 0.7)
      .attr("shape-rendering", "crispEdges");  ;*/

    // Create layer for dynamic points
    svg.append("g").attr("class", "points-layer");
  });
}, []); 

// -----------------------------------------
  // Canvas Kernel Density Heatmap
  // -----------------------------------------
  useEffect(() => {
    if (!pointData.length) return;

    const canvas = canvasRef.current;
    if (!canvas) {
    console.warn("Canvas not mounted yet");
    return;
  }

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, width, height);

    // Project points → pixel coords
    const projected = pointData.map((d) => {
      const [x, y] = projection([d.lon, d.lat]);
      return { x, y, value: d.yield };
    });

    // Build intensity pixels
    const density = d3.contourDensity()
      .x((d) => d.x)
      .y((d) => d.y)
      .size([width, height])
      .bandwidth(4)  // controls smoothing
      (projected);

    // Custom Yellow → Green color scale
    const colorScale = d3
      .scaleSequential()
      .domain([0, d3.max(density, (d) => d.value)])
      .interpolator(d3.interpolateYlGn);

    ctx.globalAlpha = 0.8; 
    // Draw contours
    density.forEach((contour) => {
      ctx.beginPath();
      d3.geoPath(null, ctx)(contour);
      ctx.fillStyle = colorScale(contour.value);
      ctx.fill();
    });



  }, [pointData, crop, year]);

// -------------------------------
  // 4. Draw rectangle-based heatmap
  // -------------------------------
/*useEffect(() => {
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

}, [pointData, crop, year]);*/


  return (
    //<svg ref={svgRef} width={960} height={500}></svg>
      <div style={{ position: "relative", width, height }}>

    <svg
    ref={svgRef}
    width={width}
    height={height}
    style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none" }}
  >
    <foreignObject
      width={width}
      height={height}
      clipPath="url(#map-clip)"  
    >
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ width: "100%", height: "100%" }}
      />
    </foreignObject>
  </svg>

  <svg
    width={width}
    height={height}
    style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none" }}
  >

  </svg>
  </div>
  );
}


