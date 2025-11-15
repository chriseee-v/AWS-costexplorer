import { useState, useEffect, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Server, HardDrive, Clock, Globe, Cpu, Loader2, Zap, Check, ChevronsUpDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface InstanceType {
  name: string;
  cpu: string;
  memory: string;
  gpu?: string;
  gpuMemory?: string;
}

interface PricingData {
  pricing: {
    [instanceType: string]: {
      [region: string]: {
        [os: string]: number;
      };
    };
  };
  instanceDetails: {
    [instanceType: string]: {
      vCPU: string;
      memory: string;
      GPU?: string;
      'GPU Memory'?: string;
    };
  };
}

interface Region {
  name: string;
  continent: "Asia" | "Europe" | "America";
}

const operatingSystems = [
  { name: "Linux", awsName: "Linux" },
  { name: "Windows", awsName: "Windows" },
  { name: "RHEL", awsName: "RHEL" },
];

// Helper function to determine continent from region name
const getContinent = (regionName: string): "Asia" | "Europe" | "America" | null => {
  const lower = regionName.toLowerCase();
  if (lower.includes("asia") || lower.includes("ap-")) {
    return "Asia";
  }
  if (lower.includes("eu ") || lower.includes("europe") || lower.startsWith("eu(")) {
    return "Europe";
  }
  if (lower.includes("us ") || lower.includes("america") || lower.includes("south america")) {
    return "America";
  }
  return null;
};

export const PricingCalculator = () => {
  const [instances, setInstances] = useState([1]);
  const [storage, setStorage] = useState([30]);
  const [hours, setHours] = useState([730]);
  const [totalCost, setTotalCost] = useState(0);
  const [pricingData, setPricingData] = useState<PricingData | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Derived state for instance types and regions
  const instanceTypes = useMemo(() => {
    if (!pricingData) return [];
    
    const types = Object.keys(pricingData.pricing)
      .map((name) => {
        const details = pricingData.instanceDetails?.[name];
        // Extract GPU info with proper null/undefined checks
        const rawGpu = details?.GPU;
        const rawGpuMemory = details?.['GPU Memory'];
        const gpu = rawGpu && typeof rawGpu === 'string' && rawGpu.trim() !== '' && rawGpu.trim().toUpperCase() !== 'NA' ? rawGpu.trim() : undefined;
        const gpuMemory = rawGpuMemory && typeof rawGpuMemory === 'string' && rawGpuMemory.trim() !== '' && rawGpuMemory.trim().toUpperCase() !== 'NA' ? rawGpuMemory.trim() : undefined;
        
        return {
          name,
          cpu: details?.vCPU || "N/A",
          memory: details?.memory || "N/A",
          gpu,
          gpuMemory,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
    
    // Debug: Log GPU instances
    const gpuInstances = types.filter(t => t.gpu);
    console.log(`[GPU Debug] Total instances: ${types.length}, GPU instances: ${gpuInstances.length}`);
    if (gpuInstances.length > 0) {
      const sample = gpuInstances.slice(0, 5).map(t => ({ 
        name: t.name, 
        gpu: t.gpu, 
        gpuMemory: t.gpuMemory,
        cpu: t.cpu,
        memory: t.memory,
        gpuType: typeof t.gpu,
        gpuTruthy: !!t.gpu
      }));
      console.log(`[GPU Debug] Sample GPU instances:`, sample);
      console.log(`[GPU Debug] First GPU instance full object:`, gpuInstances[0]);
    } else {
      // Debug: Check why no GPU instances found
      const sampleWithGpu = types.find(t => {
        const details = pricingData.instanceDetails?.[t.name];
        return details?.GPU;
      });
      if (sampleWithGpu) {
        const details = pricingData.instanceDetails?.[sampleWithGpu.name];
        console.log(`[GPU Debug] Found instance with GPU in raw data:`, {
          name: sampleWithGpu.name,
          rawGPU: details?.GPU,
          processedGPU: sampleWithGpu.gpu,
          details
        });
      }
    }
    
    return types;
  }, [pricingData]);

  // Initialize with first available instance type and region
  const [instanceType, setInstanceType] = useState("");
  const [region, setRegion] = useState("");
  const [os, setOs] = useState("Linux");
  const [instanceTypeOpen, setInstanceTypeOpen] = useState(false);
  const [instanceTypeSearch, setInstanceTypeSearch] = useState("");

  // Filter instance types based on search
  const filteredInstanceTypes = useMemo(() => {
    if (!instanceTypeSearch.trim()) return instanceTypes;
    const searchLower = instanceTypeSearch.toLowerCase();
    return instanceTypes.filter(type => 
      type.name.toLowerCase().includes(searchLower) ||
      type.cpu.toLowerCase().includes(searchLower) ||
      type.memory.toLowerCase().includes(searchLower) ||
      (type.gpu && type.gpu.toLowerCase().includes(searchLower))
    );
  }, [instanceTypes, instanceTypeSearch]);

  // Get all available regions (not filtered by instance type)
  const allRegions = useMemo(() => {
    if (!pricingData) return [];
    
    const regionSet = new Set<string>();
    Object.values(pricingData.pricing).forEach((instanceRegions) => {
      Object.keys(instanceRegions).forEach((region) => {
        if (getContinent(region)) {
          regionSet.add(region);
        }
      });
    });
    
    return Array.from(regionSet)
      .map((name) => ({
        name,
        continent: getContinent(name)!,
      }))
      .sort((a, b) => {
        // Sort by continent first, then by name
        if (a.continent !== b.continent) {
          const order = { Asia: 0, Europe: 1, America: 2 };
          return order[a.continent] - order[b.continent];
        }
        return a.name.localeCompare(b.name);
      });
  }, [pricingData]);

  // Get regions available for the selected instance type
  const regions = useMemo(() => {
    if (!pricingData || !instanceType) return allRegions;
    
    const instanceRegions = pricingData.pricing[instanceType];
    if (!instanceRegions) return [];
    
    return allRegions.filter((r) => instanceRegions[r.name] !== undefined);
  }, [pricingData, instanceType, allRegions]);

  // Get available OS options for selected instance and region
  const availableOS = useMemo(() => {
    if (!pricingData || !instanceType || !region) return operatingSystems;
    
    const osInPricing = pricingData.pricing[instanceType]?.[region];
    if (!osInPricing) return operatingSystems;
    
    return operatingSystems.filter((osOption) => 
      osInPricing[osOption.awsName] !== undefined
    );
  }, [pricingData, instanceType, region]);

  // Set initial values when data loads
  useEffect(() => {
    if (!loading && instanceTypes.length > 0 && !instanceType) {
      setInstanceType(instanceTypes[0].name);
    }
    if (!loading && regions.length > 0 && !region) {
      setRegion(regions[0].name);
    }
  }, [loading, instanceTypes, regions, instanceType, region]);

  // Update region selection when instance type changes
  useEffect(() => {
    if (!pricingData || !instanceType) return;
    
    // If current region is not available for this instance type, switch to first available
    const instanceRegions = pricingData.pricing[instanceType];
    if (!instanceRegions || !region || !instanceRegions[region]) {
      if (regions.length > 0) {
        setRegion(regions[0].name);
      }
    }
  }, [instanceType, pricingData, region, regions]);

  // Update OS selection when instance type or region changes
  useEffect(() => {
    if (!pricingData || !instanceType || !region) return;
    
    const osInPricing = pricingData.pricing[instanceType]?.[region];
    if (!osInPricing) return;
    
    // If current OS is not available, switch to first available OS
    const currentOSAvailable = operatingSystems.find(
      (osOption) => osOption.name === os && osInPricing[osOption.awsName] !== undefined
    );
    
    if (!currentOSAvailable && availableOS.length > 0) {
      setOs(availableOS[0].name);
    }
  }, [instanceType, region, pricingData, os, availableOS]);

  // Load AWS pricing data from extracted CSV
  useEffect(() => {
    const loadPricing = async () => {
      try {
        setLoading(true);
        console.log('Loading pricing data from CSV...');
        
        // Fetch the pre-parsed pricing JSON with cache busting
        const response = await fetch(`/pricing.json?t=${Date.now()}`);
        const data: PricingData = await response.json();
        
        setPricingData(data);
        console.log('Pricing data loaded from CSV:', data);
        console.log(`Loaded ${Object.keys(data.pricing).length} instance types`);
        console.log(`Loaded ${new Set(Object.values(data.pricing).flatMap(r => Object.keys(r))).size} regions`);
        console.log(`Loaded ${Object.keys(data.instanceDetails || {}).length} instance details`);
        // Debug: Check a sample GPU instance
        const gpuInstances = Object.keys(data.pricing).filter(inst => 
          data.instanceDetails?.[inst]?.GPU && data.instanceDetails[inst].GPU.trim() !== '' && data.instanceDetails[inst].GPU.trim().toUpperCase() !== 'NA'
        );
        if (gpuInstances.length > 0) {
          const sampleGpuInst = gpuInstances[0];
          console.log(`Sample GPU instance ${sampleGpuInst} details:`, data.instanceDetails?.[sampleGpuInst]);
          console.log(`Total GPU instances found: ${gpuInstances.length}`);
        }
        
        toast({
          title: "Pricing data loaded",
          description: `Loaded ${Object.keys(data.pricing).length} instance types from CSV`,
        });
      } catch (error) {
        console.error('Error loading pricing:', error);
        toast({
          title: "Error loading pricing",
          description: "Could not load pricing data",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadPricing();
  }, [toast]);

  useEffect(() => {
    if (!loading && pricingData && instanceType && region && os) {
      calculateCost();
    }
  }, [instanceType, instances, storage, hours, region, os, loading, pricingData]);

  const calculateCost = () => {
    if (!pricingData || !instanceType || !region || !os) {
      setTotalCost(0);
      return;
    }

    const selectedOS = operatingSystems.find((o) => o.name === os);
    if (!selectedOS) {
      setTotalCost(0);
      return;
    }

    // Get pricing from CSV data
    const hourlyRate = pricingData.pricing[instanceType]?.[region]?.[selectedOS.awsName];
    if (hourlyRate === undefined || hourlyRate === null) {
      console.warn(`No pricing found for ${instanceType} in ${region} with ${selectedOS.awsName}`);
      setTotalCost(0);
      return;
    }

    const instanceCost = hourlyRate * instances[0] * hours[0];
    const storageCost = storage[0] * 0.1 * instances[0];
    const total = instanceCost + storageCost;

    setTotalCost(total);
  };

  const selectedInstanceDetails = useMemo(() => {
    if (!instanceType || !pricingData) return null;
    
    // Try to get from instanceTypes array first
    const fromArray = instanceTypes.find((i) => i.name === instanceType);
    if (fromArray) {
      // Debug logging for GPU instances
      if (fromArray.gpu) {
        console.log(`[GPU Debug] Found GPU info for ${instanceType}:`, {
          gpu: fromArray.gpu,
          gpuMemory: fromArray.gpuMemory,
          fullDetails: fromArray
        });
      }
      return fromArray;
    }
    
    // Fallback to direct lookup from pricingData
    const details = pricingData.instanceDetails?.[instanceType];
    if (details) {
      const gpu = details.GPU && details.GPU.trim() !== '' && details.GPU.trim().toUpperCase() !== 'NA' ? details.GPU : undefined;
      const gpuMemory = details['GPU Memory'] && details['GPU Memory'].trim() !== '' && details['GPU Memory'].trim().toUpperCase() !== 'NA' ? details['GPU Memory'] : undefined;
      
      if (gpu) {
        console.log(`[GPU Debug] Found GPU info (fallback) for ${instanceType}:`, { gpu, gpuMemory, rawDetails: details });
      }
      
      return {
        name: instanceType,
        cpu: details.vCPU || "N/A",
        memory: details.memory || "N/A",
        gpu,
        gpuMemory,
      };
    }
    
    return null;
  }, [instanceType, instanceTypes, pricingData]);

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
                {loading && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
              </div>
              <Popover open={instanceTypeOpen} onOpenChange={setInstanceTypeOpen}>
                <PopoverTrigger asChild>
                  <button
                    role="combobox"
                    aria-expanded={instanceTypeOpen}
                    className="w-full flex h-10 items-center justify-between rounded-md border border-input bg-input px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 hover:border-primary transition-all duration-300"
                    disabled={loading || instanceTypes.length === 0}
                  >
                    <span className="truncate">
                      {instanceType 
                        ? instanceTypes.find(t => t.name === instanceType)?.name || "Select instance type"
                        : loading ? "Loading..." : "Select instance type"}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                  <Command>
                    <CommandInput 
                      placeholder="Search instance types..." 
                      value={instanceTypeSearch}
                      onValueChange={setInstanceTypeSearch}
                    />
                    <CommandList className="max-h-[300px]">
                      <CommandEmpty>No instance type found.</CommandEmpty>
                      <CommandGroup>
                        {filteredInstanceTypes.map((type) => (
                          <CommandItem
                            key={type.name}
                            value={type.name}
                            onSelect={() => {
                              setInstanceType(type.name);
                              setInstanceTypeOpen(false);
                              setInstanceTypeSearch("");
                            }}
                            className="cursor-pointer"
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                instanceType === type.name ? "opacity-100" : "opacity-0"
                              )}
                            />
                            <div className="flex items-center justify-between w-full gap-4">
                              <span className="font-medium">{type.name}</span>
                              <span className="text-xs text-muted-foreground">
                                {type.cpu} • {type.memory}
                                {type.gpu && (
                                  <span>
                                    {' • '}
                                    <span className="font-semibold text-primary">{type.gpu} GPU</span>
                                    {type.gpuMemory && ` (${type.gpuMemory})`}
                                  </span>
                                )}
                              </span>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {selectedInstanceDetails && (
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground animate-fade-in">
                  <div className="flex items-center gap-1">
                    <Cpu className="w-4 h-4" />
                    {selectedInstanceDetails.cpu}
                  </div>
                  <div className="flex items-center gap-1">
                    <Server className="w-4 h-4" />
                    {selectedInstanceDetails.memory}
                  </div>
                  {selectedInstanceDetails.gpu && (
                    <div className="flex items-center gap-1">
                      <Zap className="w-4 h-4" />
                      {selectedInstanceDetails.gpu} GPU
                      {selectedInstanceDetails.gpuMemory && ` (${selectedInstanceDetails.gpuMemory})`}
                    </div>
                  )}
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
              <Select value={region} onValueChange={setRegion} disabled={loading || regions.length === 0}>
                <SelectTrigger className="bg-input border-border hover:border-primary transition-all duration-300">
                  <SelectValue placeholder={loading ? "Loading..." : regions.length === 0 ? "No regions available" : "Select region"} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border z-50 max-h-[300px]">
                  {regions.length === 0 ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">
                      No regions available for this instance type
                    </div>
                  ) : (
                    Object.entries(
                      regions.reduce((acc, r) => {
                        if (!acc[r.continent]) acc[r.continent] = [];
                        acc[r.continent].push(r);
                        return acc;
                      }, {} as Record<string, Region[]>)
                    ).map(([continent, regionList]) => (
                      <div key={continent}>
                        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase">
                          {continent}
                        </div>
                        {regionList.map((r) => (
                          <SelectItem key={r.name} value={r.name} className="cursor-pointer hover:bg-muted pl-6">
                            {r.name}
                          </SelectItem>
                        ))}
                      </div>
                    ))
                  )}
                </SelectContent>
              </Select>
              {regions.length === 0 && instanceType && (
                <p className="text-xs text-muted-foreground">
                  This instance type is not available in any of the filtered regions
                </p>
              )}
            </div>

            {/* Operating System */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-primary" />
                <Label className="text-lg font-semibold">Operating System</Label>
              </div>
              <Select 
                value={os} 
                onValueChange={setOs}
                disabled={availableOS.length === 0}
              >
                <SelectTrigger className="bg-input border-border hover:border-primary transition-all duration-300">
                  <SelectValue placeholder={availableOS.length === 0 ? "No OS available" : "Select OS"} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border z-50">
                  {availableOS.map((osOption) => {
                    const price = pricingData?.pricing[instanceType]?.[region]?.[osOption.awsName];
                    return (
                      <SelectItem 
                        key={osOption.name} 
                        value={osOption.name} 
                        className="cursor-pointer hover:bg-muted"
                      >
                        <div className="flex items-center justify-between w-full gap-4">
                          <span>{osOption.name}</span>
                          {price !== undefined && (
                            <span className="text-xs text-muted-foreground">
                              ${price.toFixed(4)}/hr
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {availableOS.length === 0 && instanceType && region && (
                <p className="text-xs text-muted-foreground">
                  No pricing available for this instance type in this region
                </p>
              )}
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

      </div>
    </div>
  );
};
