import { useRef, useState, useCallback, useEffect } from "react";
import { SignatureStroke, SignaturePoint } from "../types";

interface Props {
  onSignatureReady: (strokes: SignatureStroke[]) => void;
  width?: number;
  height?: number;
}

export default function SignaturePad({
  onSignatureReady,
  width = 500,
  height = 200,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokes, setStrokes] = useState<SignatureStroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<SignaturePoint[]>([]);
  const [canvasWidth, setCanvasWidth] = useState(width);

  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setCanvasWidth(containerRef.current.clientWidth);
      }
    };
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const allStrokes = [...strokes];
    for (const s of allStrokes) {
      drawPoints(ctx, s.points);
    }

    if (isDrawing && currentStroke.length > 0) {
      drawPoints(ctx, currentStroke);
    }
  }, [strokes, currentStroke, isDrawing]);

  function drawPoints(
    ctx: CanvasRenderingContext2D,
    points: SignaturePoint[]
  ): void {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
  }

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  const getCanvasPoint = (
    e: React.MouseEvent | React.TouchEvent
  ): SignaturePoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX: number, clientY: number;

    if ("touches" in e) {
      if (e.touches.length === 0) return null;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const point = getCanvasPoint(e);
    if (!point) return;
    setIsDrawing(true);
    setCurrentStroke([point]);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const point = getCanvasPoint(e);
    if (!point) return;
    setCurrentStroke((prev) => [...prev, point]);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;

    if (currentStroke.length > 0) {
      const newStroke: SignatureStroke = {
        points: currentStroke,
        color: "#000000",
        width: 2,
      };
      const newStrokes = [...strokes, newStroke];
      setStrokes(newStrokes);
      onSignatureReady(newStrokes);
    }

    setIsDrawing(false);
    setCurrentStroke([]);
  };

  const clearSignature = () => {
    setStrokes([]);
    setCurrentStroke([]);
    onSignatureReady([]);
  };

  return (
    <div ref={containerRef} className="space-y-2">
      <div className="border-2 border-dashed border-gray-300 rounded-lg bg-white overflow-hidden">
        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={height}
          className="w-full touch-none cursor-crosshair"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
      </div>

      <div className="flex justify-between items-center">
        <span className="text-xs text-gray-400">
          {strokes.length > 0
            ? `Firma capturada (${strokes.reduce(
                (acc, s) => acc + s.points.length,
                0
              )} puntos)`
            : "Firme en el área superior"}
        </span>
        <button
          type="button"
          onClick={clearSignature}
          className="text-xs text-mittal-danger hover:underline"
        >
          Limpiar
        </button>
      </div>
    </div>
  );
}
