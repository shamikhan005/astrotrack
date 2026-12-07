"use client";
import { useEffect, useRef } from "react";
import { Body, Horizon } from "astronomy-engine";
import { observer, position } from "@/lib/sky";
import chartStars from "@/lib/chart-stars.json";
import { compass, type Observation, type Site } from "@/lib/model";
// Bright-star coordinates (J2000, hours/degrees). The chart is an orientation aid.
const stars = [
  [6.75, -16.72],
  [6.4, -52.7],
  [14.26, 19.18],
  [18.62, 38.78],
  [5.28, 46],
  [5.24, -8.2],
  [7.65, 5.22],
  [1.63, -57.24],
  [5.92, 7.41],
  [14.66, -60.84],
  [19.85, 8.87],
  [4.6, 16.51],
  [16.49, -26.43],
  [13.42, -11.16],
  [7.75, 28.03],
  [22.96, -29.62],
  [20.69, 45.28],
  [12.44, -63.1],
  [10.14, 11.97],
  [6.98, -28.97],
  [7.58, 31.89],
  [12.8, -59.69],
  [5.42, 6.35],
  [5.44, 28.61],
  [5.68, -1.94],
  [5.6, -1.2],
  [5.53, -0.3],
  [5.8, -9.67],
  [11.06, 61.75],
  [11.03, 56.38],
  [11.9, 53.69],
  [12.26, 57.03],
  [12.9, 55.96],
  [13.4, 54.93],
  [13.79, 49.31],
  [0.15, 59.15],
  [0.68, 56.54],
  [0.95, 60.72],
  [1.43, 60.24],
  [1.91, 63.67],
  [2.53, 89.26],
  [20.37, 40.26],
  [19.51, 27.96],
  [21.22, 30.23],
  [19.75, 45.13],
  [17.56, -37.1],
  [17.62, -43],
  [16.84, -34.29],
];
const lines = [
  [22, 8, 24, 25, 26, 22],
  [26, 5, 27, 24],
  [28, 29, 30, 31, 28],
  [31, 32, 33, 34],
  [35, 36, 37, 38, 39],
  [16, 41, 42],
  [43, 41, 44],
  [13, 47, 45, 46],
];
export default function SkyChart({
  site,
  event,
}: {
  site: Site;
  event: Observation;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      w = event.window;
    if (!w) return;
    function draw() {
      if (!w) return;
      const width = canvas.clientWidth,
        height = canvas.clientHeight,
        dpr = Math.min(devicePixelRatio, 2);
      if (!width || !height) return;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      const obs = observer(site),
        at = Date.parse(w.best);
      const x = (az: number) =>
        width * (0.5 + (((az - w.azimuth + 540) % 360) - 180) / 130);
      const y = (alt: number) => height - 35 - (alt * (height - 65)) / 90;
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, "#111a25");
      g.addColorStop(0.64, "#182b36");
      g.addColorStop(0.9, "#344448");
      g.addColorStop(1, "#17262b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      ctx.font = "10px monospace";
      ctx.lineWidth = 1;
      for (const h of [0, 30, 60]) {
        ctx.strokeStyle = "rgba(166,195,203,.15)";
        ctx.setLineDash([3, 6]);
        ctx.beginPath();
        ctx.moveTo(0, y(h));
        ctx.lineTo(width, y(h));
        ctx.stroke();
        ctx.fillStyle = "#8a9ba4";
        ctx.fillText(h + "°", 8, y(h) - 5);
      }
      ctx.setLineDash([]);
      const chartDate = new Date(at);
      for (const [ra, dec, magnitude] of chartStars) {
        const p = Horizon(chartDate, obs, ra, dec);
        const sx = x(p.azimuth);
        if (p.altitude < 0 || sx < 0 || sx > width) continue;
        ctx.fillStyle = magnitude < 3.5 ? "#b7ccd7" : "#8ca5b4";
        ctx.beginPath();
        ctx.arc(sx, y(p.altitude), (6.5 - magnitude) / 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      const pts = stars.map(([ra, dec]) => {
        const p = Horizon(new Date(at), obs, ra, dec);
        return [x(p.azimuth), y(p.altitude)];
      });
      ctx.strokeStyle = "rgba(149,179,195,.24)";
      for (const line of lines) {
        ctx.beginPath();
        line.forEach((index, i) => {
          const [sx, sy] = pts[index];
          if (i === 0 || Math.abs(sx - pts[line[i - 1]][0]) > width)
            ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();
      }
      pts.forEach(([sx, sy], i) => {
        ctx.fillStyle = i < 20 ? "#cadde3" : "#8fa8b5";
        ctx.beginPath();
        ctx.arc(sx, sy, i < 20 ? 1.65 : 1.15, 0, 2 * Math.PI);
        ctx.fill();
      });
      const body =
        event.category === "Planet"
          ? (event.title as Body)
          : event.category === "Moon"
            ? Body.Moon
            : null;
      if (body) {
        ctx.strokeStyle = "#bfb090";
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        let last: number | undefined;
        for (let i = 0; i <= 48; i++) {
          const t =
            Date.parse(w.start) +
            ((Date.parse(w.end) - Date.parse(w.start)) * i) / 48;
          const p = position(body, obs, t),
            px = x(p.azimuth);
          if (last === undefined || Math.abs(px - last) > width)
            ctx.moveTo(px, y(p.altitude));
          else ctx.lineTo(px, y(p.altitude));
          last = px;
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const px = width * 0.5,
        py = y(w.altitude);
      const glow = ctx.createRadialGradient(px, py, 0, px, py, 30);
      glow.addColorStop(0, "rgba(255,217,165,.38)");
      glow.addColorStop(1, "rgba(255,218,168,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(px - 30, py - 30, 60, 60);
      ctx.strokeStyle = "#d8bc92";
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = "#ffe5b8";
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, 2 * Math.PI);
      ctx.fill();
      ctx.font = "12px system-ui";
      ctx.fillText(
        event.category === "Meteor shower" ? "Radiant" : event.title,
        px + 15,
        py + 4,
      );
      ctx.fillStyle = "#101c22";
      ctx.fillRect(0, y(0) + 1, width, height - y(0));
      ctx.fillStyle = "#98aaa9";
      ctx.font = "10px monospace";
      ctx.textAlign = "center";
      for (let i = -1; i <= 1; i++)
        ctx.fillText(
          compass((w.azimuth + i * 45 + 360) % 360),
          x(w.azimuth + i * 45),
          height - 12,
        );
    }
    draw();
    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    return () => resize.disconnect();
  }, [site, event]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={
        event.title +
        " sky position, " +
        compass(event.window!.azimuth) +
        ", " +
        Math.round(event.window!.altitude) +
        " degrees above the horizon"
      }
    />
  );
}
