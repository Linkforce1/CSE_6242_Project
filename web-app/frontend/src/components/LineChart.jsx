import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

const LineChart = ({ crop, countries, model }) => {
  const svgRef = useRef();
  const [series, setSeries] = useState([]);

  useEffect(() => {
  if (!countries || countries.length === 0) {
    setSeries([]);       
    return;
  }

  async function fetchSeries() {
    const fetchHist = (country) =>
      fetch(
        `http://localhost:8000/api/country_timeseries?country=${country}&crop=${crop}`
      ).then((res) => res.json());
    
      const fetchPred = (country) => {
        const apiCountry = country === "USA" ? "United States" : country;
        return fetch(
          `http://localhost:8000/api/country_timeseries_predictions?country=${apiCountry}&crop=${crop}&model=${model}`
          ).then((res) => res.json());
      }

    const responses = await Promise.all(
      countries.map(async (country) => {
        // Fetch both in parallel
        const [hist, pred] = await Promise.all([
          fetchHist(country),
          fetchPred(country),
        ]);

        // Merge & sort
        const combined = [...hist, ...pred].sort((a, b) => a.year - b.year);

        return {
          country: country,
          values: combined,
        };
      })
    );

    console.log("Merged time series:", responses);
    setSeries(responses);
  }

  fetchSeries();
}, [crop, countries, model]);

  useEffect(() => {
    if (series.length === 0) {
      d3.select(svgRef.current).selectAll("*").remove();
      return
    };

    const width = 650;
    const height = 380;
    const margin = {top: 40, right: 30, bottom: 50, left: 60};

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();
    svg.attr("width", width).attr("height", height)
    .attr('transform', `translate(-0,0)`);

    // Flatten all values for scales
    const allPoints = series.flatMap((s) => s.values);

    const x = d3
      .scaleLinear()
      .domain(d3.extent(allPoints, (d) => d.year))
      .range([margin.left, width - margin.right]);

    const y = d3
      .scaleLinear()
      .domain([0, d3.max(allPoints, (d) => d.total_yield)])
      .nice()
      .range([height - margin.bottom, margin.top]);

        // ---------- Gridlines ----------
    const grid = svg.append("g").attr("stroke", "#e5e7eb").attr("stroke-opacity", 0.7);

    grid
      .selectAll("line.vert")
      .data(x.ticks(10))
      .join("line")
      .attr("x1", (d) => x(d))
      .attr("x2", (d) => x(d))
      .attr("y1", margin.top)
      .attr("y2", height - margin.bottom);

    grid
      .selectAll("line.horz")
      .data(y.ticks(6))
      .join("line")
      .attr("y1", (d) => y(d))
      .attr("y2", (d) => y(d))
      .attr("x1", margin.left)
      .attr("x2", width - margin.right);
    // Y-label
    svg
      .append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", 11)
      .attr("x", -height / 2)
      .attr("text-anchor", "middle")
      .attr("font-size", 14)
      .attr("fill", "#333")
      .text("Total Yield");

    // Axes
    svg
      .append("g")
      .attr("transform", `translate(0, ${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(10).tickFormat(d3.format("d")))
      .call((g) => g.selectAll("text").attr("font-size", 12).attr("fill", "#333"))
      .call((g) => g.select(".domain").remove());

    // X-label
    svg.append("text")
      .attr("x", width / 2)
      .attr("y", height - 10)
      .attr("text-anchor", "middle")
      .attr("font-size", 14)
      .attr("fill", "#333")
      .text("Year");

    svg
      .append("g")
      .attr("transform", `translate(${margin.left}, 0)`)
      .call(d3.axisLeft(y))
      .call((g) => g.select(".domain").remove())
      .call((g) => g.selectAll("text").attr("font-size", 12).attr("fill", "#333"));

       // ---------- Tooltip ----------
    const tooltip = d3
      .select("body")
      .append("div")
      .style("position", "absolute")
      .style("padding", "6px 10px")
      .style("background", "#1e293b")
      .style("color", "white")
      .style("border-radius", "6px")
      .style("font-size", "12px")
      .style("pointer-events", "none")
      .style("opacity", 0);

    const colors = d3.scaleOrdinal(d3.schemeSet2);
    series.forEach((s, i) => {
    const hist = s.values.filter((d) => d.year <= 2020);
    const pred = s.values.filter((d) => d.year > 2020);

  const line = d3.line()
    .x((d) => x(d.year))
    .y((d) => y(d.total_yield))
    .curve(d3.curveMonotoneX);

  // Only draw historical if data exists
  if (hist.length > 0) {
    svg.append("path")
      .datum(hist)
      .attr("fill", "none")
      .attr("stroke", colors(i))
      .attr("stroke-width", 3)
      .attr("d", line);
  }

  // Only draw predicted if data exists
  if (pred.length > 0) {
    svg.append("path")
      .datum(pred)
      .attr("fill", "none")
      .attr("stroke", colors(i))
      .attr("stroke-width", 3)
      .attr("stroke-dasharray", "6 4")
      .attr("d", line);
  }

    // Bridge line between hist end and pred start
  if (hist.length > 0 && pred.length > 0) {
    const lastHist = hist[hist.length - 1];
    const firstPred = pred[0];
    svg.append("line")
      .attr("x1", x(lastHist.year))
      .attr("y1", y(lastHist.total_yield))
      .attr("x2", x(firstPred.year))
      .attr("y2", y(firstPred.total_yield))
      .attr("stroke", colors(i))
      .attr("stroke-width", 3)
      .attr("stroke-dasharray", "6 4");
  }

  // Dots
      svg
        .selectAll(`.dot-${i}`)
        .data(s.values)
        .join("circle")
        .attr("class", `dot-${i}`)
        .attr("cx", (d) => x(d.year))
        .attr("cy", (d) => y(d.total_yield))
        .attr("r", 5)
        .attr("fill", colors(i))
        .on("mousemove", (event, d) => {
          tooltip
            .style("opacity", 1)
            .html(`${s.country}<br/>${d.year}: ${d.total_yield}`)
            .style("left", event.pageX + 15 + "px")
            .style("top", event.pageY - 15 + "px");
        })
        .on("mouseleave", () => tooltip.style("opacity", 0));

});

  }, [series]);

  //return <svg ref={svgRef}></svg>;
    return (
    <div style={{display:"flex",alignItems:"flex-start",gap:"100px"}}>
      <svg ref={svgRef}></svg>

      <div style={{ marginTop: "10px", fontSize: "14px" }}>

        {/* Historical line */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <svg width="40" height="10">
            <line x1="0" y1="5" x2="40" y2="5" stroke="black" strokeWidth="3" />
          </svg>
          Historical Yield
        </div>

        {/* Predicted line */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <svg width="40" height="10">
            <line
              x1="0"
              y1="5"
              x2="40"
              y2="5"
              stroke="black"
              strokeWidth="3"
              strokeDasharray="6 4"
            />
          </svg>
          Predicted Yield
        </div>

        {/* Country colors */}
        <div style={{ marginTop: "6px" }}>
          {series.map((s, i) => (
            <div key={s.country} style={{ display: "flex", alignItems: "center", gap: "20px" }}>
              <svg width="20" height="10">
                <rect width="20" height="10" fill={d3.schemeSet2[i]} />
              </svg>
              {s.country}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LineChart;