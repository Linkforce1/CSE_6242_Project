import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

const BarChart = ({ crop, year, limit, model}) => {
  const svgRef = useRef();

  useEffect(() => {
    if (!crop || !year) return;

    //const url = `http://localhost:8000/api/top_countries?crop=${crop}&year=${year}&limit=${limit}`;
    let url = "";
    if (year <= 2020) {
      url = `http://localhost:8000/api/top_countries?crop=${crop}&year=${year}&limit=${limit}`;
    } else {
      url = `http://localhost:8000/api/top_countries_predictions?crop=${crop}&year=${year}&limit=${limit}&model=${model}`;
    }
    fetch(url)
      .then((res) => res.json())
      .then((data) => renderChart(data));
  }, [crop, year, limit, model]);

  function renderChart(data) {
    const width = 600;
    const height = 350;
    const margin = { top: 40, right: 20, bottom: 60, left: 60 };

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    svg.attr("width", width).attr("height", height);

    const x = d3.scaleBand()
    .domain(data.map(d => d.country))
    .range([margin.left, width - margin.right])
    .padding(0.2)

    const y = d3.scaleLinear()
    .domain([0, d3.max(data, d => d.total_yield)])
    .range([height - margin.bottom, margin.top]);

    const color = d3.scaleOrdinal(d3.schemeTableau10).domain(data.map(d => d.country));

    // Axes
    svg.append("g")
    .attr("transform", `translate(0, ${height - margin.bottom})`)
    .call(d3.axisBottom(x))
    .selectAll("text")
    .attr("transform", "rotate(-40)")
    .style("text-anchor", "end");

    svg
      .append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5));

    // Bars
    svg
      .append("g")
      .selectAll("rect")
      .data(data)
      .join("rect")
      .attr("x", d => x(d.country))
      .attr("y", d => y(d.total_yield))
      .attr("width", x.bandwidth())
      .attr("height", d => height - margin.bottom - y(d.total_yield))
      .attr("fill", d=>color(d.country));
  }

  return <svg ref={svgRef}></svg>;
};

export default BarChart;