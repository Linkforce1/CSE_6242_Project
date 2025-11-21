import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

const ShapBarChart = ({ crop, model }) => {
  const svgRef = useRef();
  //const noShap = model === "LSTM";

  useEffect(() => {
    //if (noShap) return;  
    async function fetchData() {
      const res = await fetch(
        `http://localhost:8000/api/get_shap_values?crop=${crop}&model=${model}`
      );
      const data = await res.json();
      drawChart(data);
    }

    fetchData();

    function drawChart(data) {
      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();

      const width = 900;
      const height = 300;
      const margin = { top: 30, right: 20, bottom: 60, left: 400 };

      svg.attr("width", width).attr("height", height);

      const x = d3
        .scaleLinear()
        .domain([0, d3.max(data, (d) => d.shap_value)])
        .range([margin.left, width - margin.right]);

      const y = d3
        .scaleBand()
        .domain(data.map((d) => d.feature))
        .range([margin.top, height - margin.bottom])
        .padding(0.2);

      svg
        .append("g")
        .attr("transform", `translate(0, ${height - margin.bottom})`)
        .call(d3.axisBottom(x));

        //axis label
      svg.append("text")
        .attr("x", width / 2 + 200)
        .attr("y", height - 5)
        .attr("text-anchor", "middle")
        .attr("font-size", 14)
        .attr("fill", "#333")
        .text("Mean Absolute SHAP Value");


      svg
        .append("g")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(d3.axisLeft(y))
        .selectAll("text")
        .style("font-size", "14px")
        .text(function(d) {
          return d
            .replace(/maximum/gi, "max")
            .replace(/minimum/gi, "min");
        });

      svg
        .selectAll(".bar")
        .data(data)
        .enter()
        .append("rect")
        .attr("x", margin.left)
        .attr("y", (d) => y(d.feature))
        .attr("width", (d) => x(d.shap_value) - margin.left)
        .attr("height", y.bandwidth())
        .attr("fill", "#4a90e2");
    }
  }, [crop, model]);


  return <svg ref={svgRef}></svg>;
};

export default ShapBarChart;