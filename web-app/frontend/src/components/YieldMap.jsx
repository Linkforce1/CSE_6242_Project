import * as d3 from "d3";
import { useEffect, useRef, useState } from "react";
import { geoRobinson } from "d3-geo-projection";

export default function YieldMap({ crop, year }) {
  const svgRef = useRef();
  const canvasRef = useRef();
  //const [year, setYear] = useState(2010);
  //const [crop, setCrop] = useState("maize");
  const [allPointData, setAllPointData] = useState([]);
  const [pointData, setPointData] = useState([]);

// -------------------------------
  // 1. Fetch ALL points once
  // -------------------------------
  useEffect(() => {
  async function fetchAll() {
    try {
      // const res = await fetch("http://localhost:8000/api/yield_points_all"); 
      // <-- NEW endpoint that returns ALL crop+year yield points
      // const data = await res.json();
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
  // 2. Filter based on crop + year
  // -------------------------------
useEffect(() => {
  if (allPointData.length === 0) return;

  const filtered = allPointData.filter(
    (d) => d.crop === crop && d.year === year
  );
  console.log(`Filtered ${filtered.length} points for ${crop} ${year}`);
  setPointData(filtered);
}, [crop, year, allPointData]);

const width = 960;
const height = 500;
const baseProjection = geoRobinson()
  .scale(165)
  .translate([width / 2.3, height / 1.9 ]);

const projection = baseProjection
  // -------------------------------
// 3. Draw static basemap
// -------------------------------
useEffect(() => {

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


 return (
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
  