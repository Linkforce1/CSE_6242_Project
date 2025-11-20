import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

const LineChart = ({ crop, countries }) => {
  const svgRef = useRef();
  const [series, setSeries] = useState([]);

  useEffect(() => {
    if (!countries || countries.length === 0) {
    setSeries([]);       // 👈 clears chart
    return;
  }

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
    if (series.length === 0) {
  d3.select(svgRef.current).selectAll("*").remove();  // 👈 wipe chart
  return;
}

    const width = 650;
    const height = 380;
    const margin = { top: 40, right: 30, bottom: 50, left: 60 };

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();
    svg.attr("width", width).attr("height", height)
    .attr('transform', `translate(-0,0)`);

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
      .attr("y", 15)
      .attr("x", -height / 2)
      .attr("text-anchor", "middle")
      .attr("font-size", 14)
      .attr("fill", "#333")
      .text("Total Yield");
    // ---------- Axes ----------
    svg
      .append("g")
      .attr("transform", `translate(0, ${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(10).tickFormat(d3.format("d")))
      .call((g) => g.selectAll("text").attr("font-size", 12).attr("fill", "#333"))
      .call((g) => g.select(".domain").remove());

    svg
      .append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(6))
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

    const color = d3.scaleOrdinal(d3.schemeTableau10);

    // ---------- Draw Lines + Dots ----------
    series.forEach((s, i) => {
      const line = d3
        .line()
        .x((d) => x(d.year))
        .y((d) => y(d.total_yield))
        .curve(d3.curveMonotoneX);

      // Line
      svg
        .append("path")
        .datum(s.values)
        .attr("fill", "none")
        .attr("stroke", color(i))
        .attr("stroke-width", 3)
        .attr("d", line);

      // Dots
      svg
        .selectAll(`.dot-${i}`)
        .data(s.values)
        .join("circle")
        .attr("class", `dot-${i}`)
        .attr("cx", (d) => x(d.year))
        .attr("cy", (d) => y(d.total_yield))
        .attr("r", 5)
        .attr("fill", color(i))
        .on("mousemove", (event, d) => {
          tooltip
            .style("opacity", 1)
            .html(`${s.country}<br/>${d.year}: ${d.total_yield}`)
            .style("left", event.pageX + 15 + "px")
            .style("top", event.pageY - 15 + "px");
        })
        .on("mouseleave", () => tooltip.style("opacity", 0));
    });

    // ---------- Legend ----------
    // const legend = svg.append("g").attr("transform", `translate(${width / 2 - 80}, ${height - 10})`);

    // series.forEach((s, i) => {
    // const group = legend.append("g").attr("transform", `translate(${i * 120}, 0)`);

    //   group.append("circle").attr("r", 5).attr("fill", color(i));

    //   group
    //     .append("text")
    //     .text(s.country)
    //     .attr("x", 10)
    //     .attr("y", 4)
    //     .attr("font-size", 12)
    //     .attr("fill", "#333");
    // });
  }, [series]);

  return <svg ref={svgRef} />;
};

export default LineChart;