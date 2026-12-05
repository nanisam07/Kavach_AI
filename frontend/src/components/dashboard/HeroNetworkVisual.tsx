import { motion } from "framer-motion";
import { Shield } from "lucide-react";

const ORBIT_NODES = [
  { id: "01", label: "Psychology", x: 56, y: 52, color: "#635BFF", bg: "#F1EEFF" },
  { id: "02", label: "Scam Intel", x: 264, y: 52, color: "#3B82F6", bg: "#EAF2FF" },
  { id: "03", label: "Verification", x: 56, y: 204, color: "#2563EB", bg: "#EAF2FF" },
  { id: "04", label: "Assessment", x: 264, y: 204, color: "#D97706", bg: "#FEF3C7" },
  { id: "05", label: "Cognitive", x: 160, y: 242, color: "#059669", bg: "#ECFDF5" },
];

export function HeroNetworkVisual() {
  return (
    <div className="relative mx-auto flex h-[270px] w-full max-w-[330px] items-center justify-center rounded-2xl border border-[#E8EAF0] bg-[#F9FAFD] p-2">
      <svg
        viewBox="0 0 320 270"
        className="h-full w-full"
        role="img"
        aria-label="KAVACH-AI five-agent coordinated defense topology"
      >
        <circle
          cx="160"
          cy="130"
          r="94"
          fill="none"
          stroke="#E2E8F0"
          strokeDasharray="3 4"
        />
        <circle cx="160" cy="130" r="56" fill="none" stroke="#DFD8FF" />

        {ORBIT_NODES.map((node, index) => (
          <g key={node.id}>
            <line
              x1={node.x}
              y1={node.y}
              x2="160"
              y2="130"
              stroke="#DCE1EB"
              strokeWidth="1.25"
            />
            <motion.circle
              r="2.8"
              fill={node.color}
              initial={{ cx: node.x, cy: node.y, opacity: 0.25 }}
              animate={{
                cx: [node.x, 160],
                cy: [node.y, 130],
                opacity: [0.25, 0.9, 0.2],
              }}
              transition={{
                duration: 2.8,
                repeat: Infinity,
                delay: index * 0.48,
                ease: "easeInOut",
              }}
            />
          </g>
        ))}

        {ORBIT_NODES.map((node) => (
          <g key={`node-${node.id}`}>
            <circle
              cx={node.x}
              cy={node.y}
              r="18"
              fill="#FFFFFF"
              stroke="#E2E8F0"
              strokeWidth="1.25"
            />
            <text
              x={node.x}
              y={node.y + 3}
              textAnchor="middle"
              fill={node.color}
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              A{node.id}
            </text>
            <text
              x={node.x}
              y={node.y + 30}
              textAnchor="middle"
              fill="#667085"
              fontSize="9"
              fontFamily="Inter, sans-serif"
              fontWeight="500"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>

      {/* Center Hub */}
      <div className="pointer-events-none absolute left-1/2 top-[48%] flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl border border-[#DFD8FF] bg-white shadow-md">
        <Shield className="h-6 w-6 text-[#635BFF]" />
      </div>
    </div>
  );
}
