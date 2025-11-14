import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Server, HardDrive, Clock, Globe, Cpu, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AWSGlobe } from "./AWSGlobe";

interface InstanceType {
  name: string;
  hourlyRate: number;
  cpu: string;
  memory: string;
}

interface PricingData {
  [key: string]: {
    [region: string]: {
      [os: string]: number;
    };
  };
}

const instanceTypes: InstanceType[] = [
  { name: "t2.micro", hourlyRate: 0.0116, cpu: "1 vCPU", memory: "1 GB" },
  { name: "t2.small", hourlyRate: 0.023, cpu: "1 vCPU", memory: "2 GB" },
  { name: "t2.medium", hourlyRate: 0.0464, cpu: "2 vCPU", memory: "4 GB" },
  { name: "t3.large", hourlyRate: 0.0832, cpu: "2 vCPU", memory: "8 GB" },
  { name: "m5.xlarge", hourlyRate: 0.192, cpu: "4 vCPU", memory: "16 GB" },
  { name: "c5.2xlarge", hourlyRate: 0.34, cpu: "8 vCPU", memory: "16 GB" },
];

const regions = [
  { name: "US East (N. Virginia)", code: "us-east-1", location: "US East (N. Virginia)" },
  { name: "US West (Oregon)", code: "us-west-2", location: "US West (Oregon)" },
  { name: "EU (Ireland)", code: "eu-west-1", location: "EU (Ireland)" },
  { name: "Asia Pacific (Tokyo)", code: "ap-northeast-1", location: "Asia Pacific (Tokyo)" },
  { name: "Asia Pacific (Sydney)", code: "ap-southeast-2", location: "Asia Pacific (Sydney)" },
];

const operatingSystems = [
  { name: "Linux", awsName: "Linux" },
  { name: "Windows", awsName: "Windows" },
  { name: "RHEL", awsName: "RHEL" },
];

export const PricingCalculator = () => {
  const [instanceType, setInstanceType] = useState("t2.micro");
  const [instances, setInstances] = useState([1]);
  const [storage, setStorage] = useState([30]);
  const [hours, setHours] = useState([730]);
  const [region, setRegion] = useState("US East (N. Virginia)");
  const [os, setOs] = useState("Linux");
  const [totalCost, setTotalCost] = useState(0);
  const [pricingData, setPricingData] = useState<PricingData>({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Fetch real-time AWS pricing data
  useEffect(() => {
    const fetchPricing = async () => {
      try {
        setLoading(true);
        const response = await fetch('https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonEC2/current/index.json');
        const data = await response.json();
        
        const parsedPricing: PricingData = {};
        
        // Parse AWS pricing data
        Object.values(data.products).forEach((product: any) => {
          if (product.attributes?.instanceType && 
              product.attributes?.operatingSystem &&
              product.attributes?.tenancy === 'Shared' &&
              product.attributes?.preInstalledSw === 'NA') {
            
            const instanceType = product.attributes.instanceType;
            const location = product.attributes.location;
            const os = product.attributes.operatingSystem;
            
            if (!parsedPricing[instanceType]) {
              parsedPricing[instanceType] = {};
            }
            if (!parsedPricing[instanceType][location]) {
              parsedPricing[instanceType][location] = {};
            }
            
            // Find the on-demand pricing
            const sku = product.sku;
            const terms = data.terms?.OnDemand?.[sku];
            if (terms) {
              const termKey = Object.keys(terms)[0];
              const priceDimensions = terms[termKey]?.priceDimensions;
              if (priceDimensions) {
                const priceKey = Object.keys(priceDimensions)[0];
                const pricePerHour = parseFloat(priceDimensions[priceKey]?.pricePerUnit?.USD || '0');
                parsedPricing[instanceType][location][os] = pricePerHour;
              }
            }
          }
        });
        
        setPricingData(parsedPricing);
        toast({
          title: "Pricing data loaded",
          description: "Real-time AWS pricing updated successfully",
        });
      } catch (error) {
        console.error('Error fetching pricing:', error);
        toast({
          title: "Using cached pricing",
          description: "Could not fetch live pricing, using default rates",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchPricing();
  }, []);

  useEffect(() => {
    if (!loading) {
      calculateCost();
    }
  }, [instanceType, instances, storage, hours, region, os, loading, pricingData]);

  const calculateCost = () => {
    const selectedInstance = instanceTypes.find((i) => i.name === instanceType);
    const selectedRegion = regions.find((r) => r.name === region);
    const selectedOS = operatingSystems.find((o) => o.name === os);

    if (!selectedInstance || !selectedRegion || !selectedOS) return;

    // Try to get real-time pricing first
    let hourlyRate = selectedInstance.hourlyRate; // fallback
    if (pricingData[instanceType]?.[selectedRegion.location]?.[selectedOS.awsName]) {
      hourlyRate = pricingData[instanceType][selectedRegion.location][selectedOS.awsName];
    }

    const instanceCost = hourlyRate * instances[0] * hours[0];
    const storageCost = storage[0] * 0.1 * instances[0];
    const total = instanceCost + storageCost;

    setTotalCost(total);
  };

  const selectedInstanceDetails = instanceTypes.find((i) => i.name === instanceType);

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
        {/* Header */}
        <div className="text-center space-y-3 mb-12">
          <h1 className="text-5xl md:text-6xl font-bold">
            AWS <span className="text-primary">Instance</span> Calculator
          </h1>
          <p className="text-muted-foreground text-lg flex items-center justify-center gap-2">
            Configure your AWS instance and see real-time pricing
            {loading && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Configuration Panel */}
          <Card className="md:col-span-2 p-6 space-y-8 border-border bg-card">
            {/* Instance Type */}
            <div className="space-y-3 group">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-primary" />
                <Label className="text-lg font-semibold">Instance Type</Label>
              </div>
              <Select value={instanceType} onValueChange={setInstanceType}>
                <SelectTrigger className="bg-input border-border hover:border-primary transition-all duration-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border z-50">
                  {instanceTypes.map((type) => (
                    <SelectItem key={type.name} value={type.name} className="cursor-pointer hover:bg-muted">
                      <div className="flex items-center justify-between w-full gap-4">
                        <span className="font-medium">{type.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {type.cpu} • {type.memory}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedInstanceDetails && (
                <div className="flex gap-4 text-sm text-muted-foreground animate-fade-in">
                  <div className="flex items-center gap-1">
                    <Cpu className="w-4 h-4" />
                    {selectedInstanceDetails.cpu}
                  </div>
                  <div className="flex items-center gap-1">
                    <Server className="w-4 h-4" />
                    {selectedInstanceDetails.memory}
                  </div>
                </div>
              )}
            </div>

            {/* Number of Instances */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Server className="w-5 h-5 text-primary" />
                  <Label className="text-lg font-semibold">Number of Instances</Label>
                </div>
                <span className="text-2xl font-bold text-primary">{instances[0]}</span>
              </div>
              <Slider
                value={instances}
                onValueChange={setInstances}
                min={1}
                max={20}
                step={1}
                className="cursor-pointer"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1</span>
                <span>20</span>
              </div>
            </div>

            {/* Storage */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HardDrive className="w-5 h-5 text-primary" />
                  <Label className="text-lg font-semibold">Storage per Instance (GB)</Label>
                </div>
                <span className="text-2xl font-bold text-primary">{storage[0]} GB</span>
              </div>
              <Slider
                value={storage}
                onValueChange={setStorage}
                min={8}
                max={500}
                step={8}
                className="cursor-pointer"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>8 GB</span>
                <span>500 GB</span>
              </div>
            </div>

            {/* Hours per Month */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  <Label className="text-lg font-semibold">Usage Hours per Month</Label>
                </div>
                <span className="text-2xl font-bold text-primary">{hours[0]} hrs</span>
              </div>
              <Slider
                value={hours}
                onValueChange={setHours}
                min={1}
                max={730}
                step={1}
                className="cursor-pointer"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1 hr</span>
                <span>730 hrs (24/7)</span>
              </div>
            </div>

            {/* Region */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-primary" />
                <Label className="text-lg font-semibold">Region</Label>
              </div>
              <Select value={region} onValueChange={setRegion}>
                <SelectTrigger className="bg-input border-border hover:border-primary transition-all duration-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border z-50">
                  {regions.map((r) => (
                    <SelectItem key={r.name} value={r.name} className="cursor-pointer hover:bg-muted">
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Operating System */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-primary" />
                <Label className="text-lg font-semibold">Operating System</Label>
              </div>
              <Select value={os} onValueChange={setOs}>
                <SelectTrigger className="bg-input border-border hover:border-primary transition-all duration-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border z-50">
                  {operatingSystems.map((os) => (
                    <SelectItem key={os.name} value={os.name} className="cursor-pointer hover:bg-muted">
                      {os.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Card>

          {/* Cost Summary */}
          <Card className="p-6 space-y-6 border-primary/20 bg-gradient-to-br from-card to-card/50 card-glow sticky top-8 h-fit">
            <div className="text-center space-y-4">
              <h2 className="text-xl font-semibold text-muted-foreground">Estimated Monthly Cost</h2>
              <div className="relative">
                <div className="absolute inset-0 bg-primary/10 blur-3xl rounded-full animate-pulse-glow" />
                <p className="text-6xl font-bold text-primary cost-glow relative z-10">
                  ${totalCost.toFixed(2)}
                </p>
              </div>
              <p className="text-sm text-muted-foreground">per month</p>
            </div>

            <div className="space-y-3 pt-6 border-t border-border">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Instance Cost</span>
                <span className="font-semibold">
                  ${(totalCost - storage[0] * 0.1 * instances[0]).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Storage Cost</span>
                <span className="font-semibold">${(storage[0] * 0.1 * instances[0]).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm pt-3 border-t border-border">
                <span className="text-muted-foreground">Annual Estimate</span>
                <span className="font-bold text-primary">${(totalCost * 12).toFixed(2)}</span>
              </div>
            </div>

            <div className="pt-4 space-y-2 text-xs text-muted-foreground">
              <p className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Prices are estimates and may vary
              </p>
              <p className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Actual costs depend on usage patterns
              </p>
            </div>
          </Card>
        </div>

        {/* AWS Global Infrastructure Globe */}
        <div className="space-y-4 animate-fade-in">
          <div className="text-center space-y-2">
            <h2 className="text-3xl md:text-4xl font-bold">
              AWS <span className="text-primary">Global Infrastructure</span>
            </h2>
            <p className="text-muted-foreground">
              Visualizing worldwide AWS regions and data center connections
            </p>
          </div>
          <AWSGlobe />
          <div className="text-center text-sm text-muted-foreground">
            <p className="flex items-center justify-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              Interactive globe showing {regions.length} AWS regions
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
