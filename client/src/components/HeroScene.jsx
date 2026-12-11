
import { Canvas } from "@react-three/fiber";
import { Float, RoundedBox, Sparkles } from "@react-three/drei";

function MirrorPanels() {
  return (
    <group rotation={[0.15, -0.25, 0]}>
      <Float speed={1.5} rotationIntensity={0.15} floatIntensity={0.5}>
        {/* Back glass panel */}
        <RoundedBox
          args={[2.5, 3.2, 0.12]}
          radius={0.16}
          smoothness={6}
          position={[0.55, 0.15, -0.4]}
          rotation={[0, -0.25, -0.08]}
        >
          <meshPhysicalMaterial
            color="#4731a5"
            roughness={0.12}
            metalness={0.4}
            transmission={0.35}
            thickness={0.5}
            transparent
            opacity={0.9}
          />
        </RoundedBox>

        {/* Front glass panel */}
        <RoundedBox
          args={[2.5, 3.2, 0.12]}
          radius={0.16}
          smoothness={6}
          position={[-0.4, -0.15, 0.15]}
          rotation={[0, 0.22, 0.08]}
        >
          <meshPhysicalMaterial
            color="#182b56"
            roughness={0.1}
            metalness={0.5}
            transmission={0.25}
            thickness={0.6}
          />
        </RoundedBox>

        {/* Floating accent orb */}
        <mesh position={[1.35, 1.45, 0.6]}>
          <sphereGeometry args={[0.22, 32, 32]} />
          <meshStandardMaterial
            color="#8b5cf6"
            emissive="#6d28d9"
            emissiveIntensity={2}
          />
        </mesh>

        <mesh position={[-1.3, -1.3, 0.5]}>
          <sphereGeometry args={[0.12, 32, 32]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={2}
          />
        </mesh>
      </Float>
    </group>
  );
}

export default function HeroScene() {
  return (
    <div className="hero-canvas">
      <Canvas camera={{ position: [0, 0, 7], fov: 42 }}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[4, 5, 5]} intensity={3} />
        <pointLight position={[-4, -2, 3]} color="#8b5cf6" intensity={30} />

        <MirrorPanels />

        <Sparkles
          count={70}
          scale={6}
          size={2}
          speed={0.3}
          color="#a78bfa"
        />
      </Canvas>
    </div>
  );
}
