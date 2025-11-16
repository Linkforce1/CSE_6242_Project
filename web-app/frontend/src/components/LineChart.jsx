import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

const LineChart = ({ crop, countries }) => {
  const svgRef = useRef();
  const [series, setSeries] = useState([]);

  useEffect(() => {
    if (!countries || countries.length === 0) return;

    Promise.all(
      countries.map((country) =>
        fetch(
          `http://localhost:8000/api/country_timeseries?country=${country}&crop=${crop}`
        ).then((res) => res.json())
      )
    ).then((allData) => {
      const formatted = allData.map((arr, i) => ({
        country: countries[i],
        values: arr,
      }));
      console.log("📌 Raw API responses:", allData);
    console.log("📌 Formatted line series:", formatted);

      setSeries(formatted);
    });
  }, [crop, countries]);

  useEffect(() => {
    if (series.length === 0) return;

    const width = 600;
    const height = 350;
    const margin = { top: 40, right: 30, bottom: 30, left: 50 };

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();
    svg.attr("width", width).attr("height", height);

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

    // Axes
    svg
      .append("g")
      .attr("transform", `translate(0, ${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(10).tickFormat(d3.format("d")));

    svg
      .append("g")
      .attr("transform", `translate(${margin.left}, 0)`)
      .call(d3.axisLeft(y));

    const colors = d3.scaleOrdinal(d3.schemeSet2);

    // Draw line per country
    series.forEach((s, i) => {
      const line = d3
        .line()
        .x((d) => x(d.year))
        .y((d) => y(d.total_yield));

      svg
        .append("path")
        .datum(s.values)
        .attr("fill", "none")
        .attr("stroke", colors(i))
        .attr("stroke-width", 2)
        .attr("d", line);
    });
  }, [series]);

  return <svg ref={svgRef}></svg>;
};

export default LineChart;