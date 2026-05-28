import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

// ── Flickering Grid ─────────────────────────────────────────────

function FlickeringGrid({
  squareSize = 4,
  gridGap = 6,
  flickerChance = 0.2,
  color = "rgb(161, 161, 170)",
  width,
  height,
  maxOpacity = 0.08,
  className,
  ...props
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const [isInView, setIsInView] = useState(false);

  const [canvasSize, setCanvasSize] = useState({
    width: 0,
    height: 0,
  });

  const memoizedColor = useMemo(() => {
    const toRGBA = (c) => {
      const canvas = document.createElement("canvas");

      canvas.width = canvas.height = 1;

      const ctx = canvas.getContext("2d");

      if (!ctx) return "rgba(161,161,170,";

      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);

      const [r, g, b] = Array.from(
        ctx.getImageData(0, 0, 1, 1).data
      );

      return `rgba(${r}, ${g}, ${b},`;
    };

    return toRGBA(color);
  }, [color]);

  const setupCanvas = useCallback(
    (canvas, w, h) => {
      const dpr = window.devicePixelRatio || 1;

      canvas.width = w * dpr;
      canvas.height = h * dpr;

      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const cols = Math.floor(w / (squareSize + gridGap));

      const rows = Math.floor(h / (squareSize + gridGap));

      const squares = new Float32Array(cols * rows);

      for (let i = 0; i < squares.length; i++) {
        squares[i] = Math.random() * maxOpacity;
      }

      return {
        cols,
        rows,
        squares,
        dpr,
      };
    },
    [squareSize, gridGap, maxOpacity]
  );

  const updateSquares = useCallback(
    (squares, deltaTime) => {
      for (let i = 0; i < squares.length; i++) {
        if (Math.random() < flickerChance * deltaTime) {
          squares[i] = Math.random() * maxOpacity;
        }
      }
    },
    [flickerChance, maxOpacity]
  );

  const drawGrid = useCallback(
    (
      ctx,
      w,
      h,
      cols,
      rows,
      squares,
      dpr
    ) => {
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const opacity = squares[i * rows + j];

          ctx.fillStyle = `${memoizedColor}${opacity})`;

          ctx.fillRect(
            i * (squareSize + gridGap) * dpr,
            j * (squareSize + gridGap) * dpr,
            squareSize * dpr,
            squareSize * dpr
          );
        }
      }
    },
    [memoizedColor, squareSize, gridGap]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;

    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    let animationFrameId;
    let gridParams;

    const updateCanvasSize = () => {
      const newWidth = width || container.clientWidth;

      const newHeight = height || container.clientHeight;

      setCanvasSize({
        width: newWidth,
        height: newHeight,
      });

      gridParams = setupCanvas(
        canvas,
        newWidth,
        newHeight
      );
    };

    updateCanvasSize();

    let lastTime = 0;

    const animate = (time) => {
      if (!isInView) return;

      const deltaTime = (time - lastTime) / 1000;

      lastTime = time;

      updateSquares(
        gridParams.squares,
        deltaTime
      );

      drawGrid(
        ctx,
        canvas.width,
        canvas.height,
        gridParams.cols,
        gridParams.rows,
        gridParams.squares,
        gridParams.dpr
      );

      animationFrameId =
        requestAnimationFrame(animate);
    };

    const resizeObserver =
      new ResizeObserver(updateCanvasSize);

    resizeObserver.observe(container);

    const intersectionObserver =
      new IntersectionObserver(
        ([entry]) =>
          setIsInView(entry.isIntersecting),
        {
          threshold: 0,
        }
      );

    intersectionObserver.observe(canvas);

    if (isInView) {
      animationFrameId =
        requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(animationFrameId);

      resizeObserver.disconnect();

      intersectionObserver.disconnect();
    };
  }, [
    setupCanvas,
    updateSquares,
    drawGrid,
    width,
    height,
    isInView,
  ]);

  return (
    <div
      ref={containerRef}
      className={`h-full w-full ${
        className ?? ""
      }`}
      {...props}
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none"
        style={{
          width: canvasSize.width,
          height: canvasSize.height,
        }}
      />
    </div>
  );
}

// ── Background ─────────────────────────────────────────────────

export function AnimatedBackground({
  children,
}) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-zinc-950">
      {/* Grid */}
      <div className="absolute inset-0 opacity-20">
        <FlickeringGrid />
      </div>

      {/* Soft radial atmosphere */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03),transparent_70%)]" />
      </div>

      {/* Content */}
      <div className="relative z-10 min-h-screen">
        {children}
      </div>
    </div>
  );
}