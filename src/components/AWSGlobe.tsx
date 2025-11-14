import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, Line } from '@react-three/drei';
import * as THREE from 'three';

// AWS regions with their approximate coordinates
const awsRegions = [
  { name: 'US East (N. Virginia)', lat: 38.9072, lng: -77.0369 },
  { name: 'US East (Ohio)', lat: 40.4173, lng: -82.9071 },
  { name: 'US West (N. California)', lat: 37.7749, lng: -122.4194 },
  { name: 'US West (Oregon)', lat: 45.5152, lng: -122.6784 },
  { name: 'EU (Ireland)', lat: 53.3498, lng: -6.2603 },
  { name: 'EU (Frankfurt)', lat: 50.1109, lng: 8.6821 },
  { name: 'EU (London)', lat: 51.5074, lng: -0.1278 },
  { name: 'Asia Pacific (Tokyo)', lat: 35.6762, lng: 139.6503 },
  { name: 'Asia Pacific (Singapore)', lat: 1.3521, lng: 103.8198 },
  { name: 'Asia Pacific (Sydney)', lat: -33.8688, lng: 151.2093 },
  { name: 'Asia Pacific (Mumbai)', lat: 19.0760, lng: 72.8777 },
  { name: 'South America (São Paulo)', lat: -23.5505, lng: -46.6333 },
];

// Convert lat/lng to 3D coordinates on a sphere
const latLngToVector3 = (lat: number, lng: number, radius: number) => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
};

const WireframeGlobe = () => {
  const globeRef = useRef<THREE.Group>(null);
  
  useFrame(() => {
    if (globeRef.current) {
      globeRef.current.rotation.y += 0.002;
    }
  });

  const radius = 2;

  // Generate connection lines between regions
  const connections = useMemo(() => {
    const lines = [];
    for (let i = 0; i < awsRegions.length; i++) {
      for (let j = i + 1; j < awsRegions.length; j++) {
        // Only create connections between some regions (not all to avoid clutter)
        if (Math.random() > 0.7) {
          const start = latLngToVector3(awsRegions[i].lat, awsRegions[i].lng, radius);
          const end = latLngToVector3(awsRegions[j].lat, awsRegions[j].lng, radius);
          
          // Create arc between points
          const distance = start.distanceTo(end);
          const midPoint = new THREE.Vector3()
            .addVectors(start, end)
            .multiplyScalar(0.5)
            .normalize()
            .multiplyScalar(radius + distance * 0.3);
          
          const curve = new THREE.QuadraticBezierCurve3(start, midPoint, end);
          const points = curve.getPoints(20);
          
          lines.push(points);
        }
      }
    }
    return lines;
  }, []);

  const regionMarkers = useMemo(() => {
    return awsRegions.map(region => {
      const position = latLngToVector3(region.lat, region.lng, radius);
      return { position, name: region.name };
    });
  }, []);

  return (
    <group ref={globeRef}>
      {/* Wireframe globe */}
      <Sphere args={[radius, 32, 32]}>
        <meshBasicMaterial 
          color="#FFC107" 
          wireframe 
          transparent 
          opacity={0.3}
        />
      </Sphere>

      {/* Inner glow sphere */}
      <Sphere args={[radius * 0.99, 32, 32]}>
        <meshBasicMaterial 
          color="#FFC107" 
          transparent 
          opacity={0.1}
          side={THREE.BackSide}
        />
      </Sphere>

      {/* Outer glow */}
      <Sphere args={[radius * 1.05, 32, 32]}>
        <meshBasicMaterial 
          color="#FFC107" 
          transparent 
          opacity={0.05}
          side={THREE.BackSide}
        />
      </Sphere>

      {/* Region markers */}
      {regionMarkers.map((marker, idx) => (
        <mesh key={idx} position={marker.position}>
          <sphereGeometry args={[0.03, 16, 16]} />
          <meshBasicMaterial color="#FFC107" />
          
          {/* Marker glow */}
          <mesh>
            <sphereGeometry args={[0.05, 16, 16]} />
            <meshBasicMaterial 
              color="#FFC107" 
              transparent 
              opacity={0.3}
            />
          </mesh>
        </mesh>
      ))}

      {/* Connection lines */}
      {connections.map((points, idx) => (
        <Line
          key={idx}
          points={points}
          color="#FFC107"
          lineWidth={1}
          transparent
          opacity={0.4}
        />
      ))}
    </group>
  );
};

export const AWSGlobe = () => {
  return (
    <div className="w-full h-[500px] rounded-lg overflow-hidden border border-border bg-card/50">
      <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#FFC107" />
        <WireframeGlobe />
        <OrbitControls 
          enableZoom={true}
          enablePan={false}
          minDistance={3}
          maxDistance={8}
          autoRotate={false}
        />
      </Canvas>
    </div>
  );
};
