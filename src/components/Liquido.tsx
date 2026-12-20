"use client";
import { useEffect, useRef } from "react";

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision mediump float;uniform float t;uniform float r;varying vec2 v;
vec2 h(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(dot(h(i),f),dot(h(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(h(i+vec2(0,1)),f-vec2(0,1)),dot(h(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
float b(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.1+vec2(1.7,9.2);a*=.5;}return s;}
void main(){vec2 u=vec2(v.x*r,v.y)*2.1;vec2 q=vec2(b(u+t),b(u+vec2(5.2,1.3)+t*.6));float f=b(u+3.6*q+vec2(t*.4,0.))*.5+.5;
vec3 c=mix(vec3(.085,.072,.062),vec3(.19,.135,.085),smoothstep(.3,.6,f));c=mix(c,vec3(.38,.25,.09),smoothstep(.55,.8,f)*.6);c=mix(c,vec3(.91,.69,.17),smoothstep(.6,.82,f)*.55);
gl_FragColor=vec4(c,1.);}`;

/** Fondo líquido en WebGL sin bibliotecas: un tercio de tamaño, 30 imágenes por segundo y solo a la vista. */
export function Liquido() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    let id = 0;
    let parar = () => {};
    const montar = () => {
      const gl = c.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
      if (!gl) return;
      const prog = gl.createProgram()!;
      for (const [tipo, txt] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
        const s = gl.createShader(tipo)!;
        gl.shaderSource(s, txt);
        gl.compileShader(s);
        gl.attachShader(prog, s);
      }
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const p = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(p);
      gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      const t = gl.getUniformLocation(prog, "t");
      const r = gl.getUniformLocation(prog, "r");
      const pintar = (ms: number) => {
        const w = Math.max(1, Math.round(c.clientWidth / 3));
        const h = Math.max(1, Math.round(c.clientHeight / 3));
        if (c.width !== w || c.height !== h) {
          c.width = w;
          c.height = h;
          gl.viewport(0, 0, w, h);
        }
        gl.uniform1f(t, 4 + ms * 0.00006);
        gl.uniform1f(r, w / h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        c.dataset.listo = "";
      };
      pintar(0);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      let ultimo = 0;
      const bucle = (ms: number) => {
        id = requestAnimationFrame(bucle);
        if (ms - ultimo < 33) return;
        ultimo = ms;
        pintar(ms);
      };
      const visible = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(id);
        if (e.isIntersecting) id = requestAnimationFrame(bucle);
      });
      visible.observe(c);
      parar = () => visible.disconnect();
    };
    // No se prepara hasta que la persona se acerca.
    const cerca = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        cerca.disconnect();
        montar();
      },
      { rootMargin: "400px" },
    );
    cerca.observe(c);
    return () => {
      cerca.disconnect();
      parar();
      cancelAnimationFrame(id);
    };
  }, []);
  return <canvas ref={ref} className="liquido" aria-hidden />;
}
