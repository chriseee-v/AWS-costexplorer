import { useEffect, useRef } from 'react';
import * as am5 from '@amcharts/amcharts5';
import * as am5map from '@amcharts/amcharts5/map';
import am5geodata_worldLow from '@amcharts/amcharts5-geodata/worldLow';
import am5themes_Animated from '@amcharts/amcharts5/themes/Animated';

// AWS regions with their approximate coordinates - filtered to Asia, Europe, and America only
const awsRegions = [
  // Asia Pacific regions
  { name: 'Asia Pacific (Tokyo)', lat: 35.6762, lng: 139.6503 },
  { name: 'Asia Pacific (Singapore)', lat: 1.3521, lng: 103.8198 },
  { name: 'Asia Pacific (Sydney)', lat: -33.8688, lng: 151.2093 },
  { name: 'Asia Pacific (Mumbai)', lat: 19.0760, lng: 72.8777 },
  { name: 'Asia Pacific (Seoul)', lat: 37.5665, lng: 126.9780 },
  { name: 'Asia Pacific (Hong Kong)', lat: 22.3193, lng: 114.1694 },
  { name: 'Asia Pacific (Osaka)', lat: 34.6937, lng: 135.5023 },
  { name: 'Asia Pacific (Jakarta)', lat: -6.2088, lng: 106.8456 },
  { name: 'Asia Pacific (Melbourne)', lat: -37.8136, lng: 144.9631 },
  { name: 'Asia Pacific (Hyderabad)', lat: 17.3850, lng: 78.4867 },
  // Europe regions
  { name: 'EU (Ireland)', lat: 53.3498, lng: -6.2603 },
  { name: 'EU (Frankfurt)', lat: 50.1109, lng: 8.6821 },
  { name: 'EU (London)', lat: 51.5074, lng: -0.1278 },
  { name: 'EU (Paris)', lat: 48.8566, lng: 2.3522 },
  { name: 'EU (Milan)', lat: 45.4642, lng: 9.1900 },
  { name: 'EU (Stockholm)', lat: 59.3293, lng: 18.0686 },
  { name: 'Europe (Spain)', lat: 40.4168, lng: -3.7038 },
  { name: 'Europe (Zurich)', lat: 47.3769, lng: 8.5417 },
  // America regions
  { name: 'US East (N. Virginia)', lat: 38.9072, lng: -77.0369 },
  { name: 'US East (Ohio)', lat: 40.4173, lng: -82.9071 },
  { name: 'US West (N. California)', lat: 37.7749, lng: -122.4194 },
  { name: 'US West (Oregon)', lat: 45.5152, lng: -122.6784 },
  { name: 'US East (Boston)', lat: 42.3601, lng: -71.0589 },
  { name: 'US East (Chicago)', lat: 41.8781, lng: -87.6298 },
  { name: 'US East (Dallas)', lat: 32.7767, lng: -96.7970 },
  { name: 'US West (Los Angeles)', lat: 34.0522, lng: -118.2437 },
  { name: 'US West (Seattle)', lat: 47.6062, lng: -122.3321 },
  { name: 'South America (Sao Paulo)', lat: -23.5505, lng: -46.6333 },
];

interface AWSGlobeProps {
  fullScreen?: boolean;
}

export const AWSGlobe = ({ fullScreen = false }: AWSGlobeProps) => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    // Create root element
    const root = am5.Root.new(chartRef.current);

    // Set themes
    root.setThemes([am5themes_Animated.new(root)]);

    // Create the map chart
    const chart = root.container.children.push(
      am5map.MapChart.new(root, {
        panX: 'rotateX',
        panY: 'rotateY',
        projection: am5map.geoOrthographic(),
        paddingBottom: 0,
        paddingTop: 0,
        paddingLeft: 0,
        paddingRight: 0,
        wheelable: false,
        pinchZoom: false,
        maxZoomLevel: 1,
        minZoomLevel: 1,
        zoomLevel: 1,
      })
    );

    // Disable zoom controls completely
    chart.set('zoomControl', undefined);

    // Create series for background fill
    const backgroundSeries = chart.series.push(am5map.MapPolygonSeries.new(root, {}));
    backgroundSeries.mapPolygons.template.setAll({
      fill: am5.color(0x0a1f14),
      fillOpacity: 0.3,
      strokeOpacity: 0,
    });

    backgroundSeries.data.push({
      geometry: am5map.getGeoRectangle(90, 180, -90, -180),
    });

    // Create main polygon series for countries
    const polygonSeries = chart.series.push(
      am5map.MapPolygonSeries.new(root, {
        geoJSON: am5geodata_worldLow,
      })
    );

    polygonSeries.mapPolygons.template.setAll({
      fill: am5.color(0x1a4d2e),
      fillOpacity: 0.8,
      strokeWidth: 0.5,
      stroke: am5.color(0x2a5f3f),
      tooltipText: '{name}',
    });

    // Create line series for trajectory lines
    const lineSeries = chart.series.push(am5map.MapLineSeries.new(root, {}));
    lineSeries.mapLines.template.setAll({
      stroke: am5.color(0xffc107),
      strokeOpacity: 0,
      strokeWidth: 2,
    });

    // Create point series for markers
    const pointSeries = chart.series.push(am5map.MapPointSeries.new(root, {}));

    pointSeries.bullets.push(function () {
      const container = am5.Container.new(root, {});

      // Outer glow ring
      const outerRing = container.children.push(
        am5.Circle.new(root, {
          radius: 8,
          fill: am5.color(0xffc107),
          fillOpacity: 0.2,
        })
      );

      // Middle ring
      const middleRing = container.children.push(
        am5.Circle.new(root, {
          radius: 5,
          fill: am5.color(0xffc107),
          fillOpacity: 0.5,
        })
      );

      // Core dot
      const core = container.children.push(
        am5.Circle.new(root, {
          radius: 3,
          fill: am5.color(0xffc107),
          tooltipText: '{name}',
          tooltipY: 0,
        })
      );

      // Animate the rings
      outerRing.animate({
        key: 'radius',
        from: 8,
        to: 12,
        duration: 2000,
        loops: Infinity,
        easing: am5.ease.inOut(am5.ease.cubic),
      });

      outerRing.animate({
        key: 'fillOpacity',
        from: 0.2,
        to: 0,
        duration: 2000,
        loops: Infinity,
        easing: am5.ease.inOut(am5.ease.cubic),
      });

      middleRing.animate({
        key: 'radius',
        from: 5,
        to: 8,
        duration: 2000,
        loops: Infinity,
        easing: am5.ease.inOut(am5.ease.cubic),
      });

      middleRing.animate({
        key: 'fillOpacity',
        from: 0.5,
        to: 0.2,
        duration: 2000,
        loops: Infinity,
        easing: am5.ease.inOut(am5.ease.cubic),
      });

      return am5.Bullet.new(root, {
        sprite: container,
      });
    });

    // Add AWS region markers
    const regionData = awsRegions.map((region) => ({
      geometry: { type: 'Point', coordinates: [region.lng, region.lat] },
      name: region.name,
    }));

    pointSeries.data.setAll(regionData);

    // Dynamic traveling dots system
    const travelingDotSeries = chart.series.push(am5map.MapPointSeries.new(root, {}));
    
    travelingDotSeries.bullets.push(function () {
      const circle = am5.Circle.new(root, {
        radius: 6,
        fill: am5.color(0xff6b6b),
        fillOpacity: 1,
      });

      const outerCircle = am5.Circle.new(root, {
        radius: 10,
        fill: am5.color(0xff6b6b),
        fillOpacity: 0.3,
      });

      const container = am5.Container.new(root, {});
      container.children.push(outerCircle);
      container.children.push(circle);

      // Pulse animation
      circle.animate({
        key: 'radius',
        from: 6,
        to: 8,
        duration: 1000,
        loops: Infinity,
        easing: am5.ease.inOut(am5.ease.sine),
      });

      return am5.Bullet.new(root, {
        sprite: container,
      });
    });

    // Chain connection system - connect between AWS regions
    const connectionChain: any[] = [];
    const maxChainLength = 3; // Keep only last 3 connections visible
    let currentRegion: { lng: number; lat: number; name: string } | null = null;

    const getRandomAWSRegion = () => {
      // Pick a random AWS region from our list
      const randomRegion = awsRegions[Math.floor(Math.random() * awsRegions.length)];
      return {
        lng: randomRegion.lng,
        lat: randomRegion.lat,
        name: randomRegion.name
      };
    };

    const createChainConnection = () => {
      // Get next AWS region
      const nextRegion = getRandomAWSRegion();

      // If this is the first region, just set it and create a dot
      if (!currentRegion) {
        currentRegion = nextRegion;
        travelingDotSeries.data.push({
          geometry: { type: 'Point', coordinates: [nextRegion.lng, nextRegion.lat] },
        });
        return;
      }

      // Don't connect to the same region
      if (currentRegion.name === nextRegion.name) {
        // Try again with a different region
        setTimeout(() => createChainConnection(), 100);
        return;
      }

      // Create line from current to next region
      const lineDataItem = lineSeries.pushDataItem({
        geometry: {
          type: 'LineString',
          coordinates: [
            [currentRegion.lng, currentRegion.lat],
            [nextRegion.lng, nextRegion.lat],
          ],
        },
      });

      const line = lineDataItem.get('mapLine');
      if (!line) return;

      // Animate line appearing
      line.set('strokeOpacity', 0);
      line.animate({
        key: 'strokeOpacity',
        to: 0.8,
        duration: 600,
        easing: am5.ease.linear,
      });

      line.animate({
        key: 'strokeWidth',
        from: 1,
        to: 2.5,
        duration: 600,
        easing: am5.ease.linear,
      });

      // Add to chain
      connectionChain.push({ lineDataItem, line });

      // Move traveling dot to new location
      travelingDotSeries.data.clear();
      travelingDotSeries.data.push({
        geometry: { type: 'Point', coordinates: [nextRegion.lng, nextRegion.lat] },
      });

      // If chain is too long, remove oldest connection
      if (connectionChain.length > maxChainLength) {
        const oldestConnection = connectionChain.shift();
        if (oldestConnection) {
          const oldLine = oldestConnection.line;
          oldLine.animate({
            key: 'strokeOpacity',
            to: 0,
            duration: 500,
            easing: am5.ease.linear,
          }).then(() => {
            lineSeries.data.removeValue(oldestConnection.lineDataItem);
          });
        }
      }

      // Update current region
      currentRegion = nextRegion;
    };

    // Start the chain after a delay to ensure everything is ready
    setTimeout(() => {
      // Start the chain with initial region
      createChainConnection();
      
      // Create new connections continuously between AWS regions
      const lineInterval = setInterval(() => {
        createChainConnection();
      }, 1500); // New connection every 1.5 seconds

      (chart as any)._lineInterval = lineInterval;
    }, 1000);

    // Enable continuous rotation
    let animation: any;
    const startRotation = () => {
      animation = chart.animate({
        key: 'rotationX',
        from: chart.get('rotationX', 0),
        to: chart.get('rotationX', 0) + 360,
        duration: 60000,
        loops: Infinity,
      });
    };

    startRotation();

    // Resume rotation after user interaction
    let interactionTimeout: NodeJS.Timeout;
    
    chart.chartContainer.events.on('pointerdown', () => {
      if (animation) {
        animation.stop();
      }
      clearTimeout(interactionTimeout);
    });

    chart.chartContainer.events.on('pointerup', () => {
      clearTimeout(interactionTimeout);
      interactionTimeout = setTimeout(() => {
        startRotation();
      }, 2000); // Resume rotation 2 seconds after user stops interacting
    });

    chart.chartContainer.events.on('wheel', () => {
      if (animation) {
        animation.stop();
      }
      clearTimeout(interactionTimeout);
      interactionTimeout = setTimeout(() => {
        startRotation();
      }, 2000);
    });

    // Make stuff animate on load
    chart.appear(1000, 100);

    // Hide amCharts watermark using MutationObserver to catch it when it's added
    const hideWatermark = () => {
      if (!chartRef.current) return;
      
      // Find all anchor tags and check if they're the watermark
      const allLinks = chartRef.current.querySelectorAll('a');
      allLinks.forEach((link) => {
        const htmlLink = link as HTMLAnchorElement;
        // Check if it's the amCharts watermark link
        if (htmlLink.href && (
          htmlLink.href.includes('amcharts.com') ||
          htmlLink.href.includes('amcharts') ||
          htmlLink.getAttribute('target') === '_blank'
        )) {
          // Hide the link element
          htmlLink.style.display = 'none';
          htmlLink.style.visibility = 'hidden';
          htmlLink.style.opacity = '0';
          htmlLink.style.pointerEvents = 'none';
          htmlLink.style.position = 'absolute';
          htmlLink.style.left = '-9999px';
          htmlLink.style.width = '0';
          htmlLink.style.height = '0';
          htmlLink.style.overflow = 'hidden';
          // Also try to remove it from DOM
          try {
            htmlLink.remove();
          } catch (e) {
            // If remove fails, just hide it
          }
        }
      });

      // Also check for any elements with logo-related classes or IDs
      const logoElements = chartRef.current.querySelectorAll('[class*="logo" i], [id*="logo" i], [class*="Logo"], [id*="Logo"]');
      logoElements.forEach((el) => {
        const htmlEl = el as HTMLElement;
        htmlEl.style.display = 'none';
        htmlEl.style.visibility = 'hidden';
        htmlEl.style.opacity = '0';
        htmlEl.style.pointerEvents = 'none';
      });
    };

    // Hide immediately and set up observer
    hideWatermark();
    
    const observer = new MutationObserver(() => {
      hideWatermark();
    });

    if (chartRef.current) {
      observer.observe(chartRef.current, {
        childList: true,
        subtree: true,
        attributes: true,
      });
    }

    // Also hide periodically as backup
    const hideInterval = setInterval(hideWatermark, 500);

    return () => {
      if ((chart as any)._lineInterval) {
        clearInterval((chart as any)._lineInterval);
      }
      clearTimeout(interactionTimeout);
      observer.disconnect();
      clearInterval(hideInterval);
      root.dispose();
    };
  }, []);

  return (
    <>
      <style>{`
        /* Aggressive watermark hiding - target all possible watermark elements */
        a[href*="amcharts"],
        a[href*="amcharts.com"],
        a[target="_blank"][href*="http"],
        .amcharts-Logo,
        [class*="Logo"],
        [class*="logo"],
        [id*="logo"],
        [id*="Logo"] {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
          position: absolute !important;
          left: -9999px !important;
          width: 0 !important;
          height: 0 !important;
          overflow: hidden !important;
          z-index: -9999 !important;
        }
        /* Hide watermark that might be drawn on canvas by covering bottom-right area */
        canvas.am5-layer-30::after {
          content: '';
          position: absolute;
          bottom: 0;
          right: 0;
          width: 100px;
          height: 30px;
          background: transparent;
          z-index: 9999;
          pointer-events: none;
        }
      `}</style>
      <div
        ref={chartRef}
        className={fullScreen ? 'w-full h-full' : 'w-full h-[700px] rounded-lg'}
        style={{ background: 'transparent', position: 'relative' }}
      >
        {/* Overlay to cover watermark in bottom-right corner */}
        <div
          className="absolute bottom-0 right-0 w-[120px] h-[35px] bg-background z-[10000] pointer-events-none"
          style={{
            background: 'hsl(0 0% 7%)', // Match the background color
          }}
        />
      </div>
    </>
  );
};
