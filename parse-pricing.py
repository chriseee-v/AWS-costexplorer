#!/usr/bin/env python3
"""
Parse AWS pricing CSV and extract OnDemand pricing for Asia, Europe, and America regions.
Generates a pricing.json file with all instance types and their prices.
"""

import csv
import json
import sys
from collections import defaultdict

def is_target_region(location):
    """Check if location is in Asia, Europe, or America."""
    location_lower = location.lower()
    return (
        'asia' in location_lower or
        'europe' in location_lower or
        'eu ' in location_lower or
        'america' in location_lower or
        location_lower.startswith('us ') or
        'n. virginia' in location_lower or
        'oregon' in location_lower or
        'ohio' in location_lower or
        'california' in location_lower
    )

def normalize_os(os_name):
    """Normalize OS names to match frontend expectations."""
    os_lower = os_name.lower()
    if 'linux' in os_lower and 'rhel' not in os_lower:
        return 'Linux'
    elif 'rhel' in os_lower or 'red hat' in os_lower:
        return 'RHEL'
    elif 'windows' in os_lower:
        return 'Windows'
    return os_name

def parse_csv(csv_file):
    """Parse the CSV file and extract pricing data."""
    pricing_data = defaultdict(lambda: defaultdict(lambda: defaultdict(float)))
    instance_details = defaultdict(lambda: {'vCPU': '', 'memory': '', 'GPU': '', 'GPU Memory': ''})
    
    # Track which instance types we've seen for each region
    instance_regions = defaultdict(set)
    
    print("Parsing CSV file...")
    
    with open(csv_file, 'r', encoding='utf-8') as f:
        # Skip metadata lines
        for _ in range(5):
            f.readline()
        
        reader = csv.DictReader(f)
        row_count = 0
        
        for row in reader:
            row_count += 1
            if row_count % 100000 == 0:
                print(f"Processed {row_count} rows...")
            
            # Only process OnDemand pricing
            term_type = row.get('TermType', '').strip()
            if term_type != 'OnDemand':
                continue
            
            location = row.get('Location', '').strip()
            if not location or not is_target_region(location):
                continue
            
            instance_type = row.get('Instance Type', '').strip()
            if not instance_type:
                continue
            
            os = row.get('Operating System', '').strip()
            if not os:
                continue
            
            price_str = row.get('PricePerUnit', '').strip()
            if not price_str:
                continue
            
            try:
                price = float(price_str)
                if price <= 0:
                    continue
            except ValueError:
                continue
            
            # Normalize OS
            normalized_os = normalize_os(os)
            
            # Store pricing (use minimum price if multiple entries exist)
            current_price = pricing_data[instance_type][location].get(normalized_os, float('inf'))
            if price < current_price:
                pricing_data[instance_type][location][normalized_os] = price
            
            # Store instance details (vCPU, Memory, GPU, GPU Memory)
            vcpu = row.get('vCPU', '').strip()
            memory = row.get('Memory', '').strip()
            gpu = row.get('GPU', '').strip()
            gpu_memory = row.get('GPU Memory', '').strip()
            
            if vcpu and not instance_details[instance_type]['vCPU']:
                instance_details[instance_type]['vCPU'] = vcpu
            if memory and not instance_details[instance_type]['memory']:
                instance_details[instance_type]['memory'] = memory
            if gpu and not instance_details[instance_type]['GPU']:
                instance_details[instance_type]['GPU'] = gpu
            if gpu_memory and not instance_details[instance_type]['GPU Memory']:
                instance_details[instance_type]['GPU Memory'] = gpu_memory
            
            # Track which regions have this instance type
            instance_regions[instance_type].add(location)
    
    print(f"Total rows processed: {row_count}")
    print(f"Unique instance types found: {len(pricing_data)}")
    
    # Convert defaultdict to regular dict and filter out empty entries
    result = {}
    for instance_type, regions in pricing_data.items():
        if not regions:
            continue
        result[instance_type] = {}
        for region, os_prices in regions.items():
            if os_prices:
                result[instance_type][region] = dict(os_prices)
    
    return result, dict(instance_details)

def main():
    csv_file = 'index.csv'
    output_file = 'public/pricing.json'
    
    print("Starting CSV parsing...")
    pricing_data, instance_details = parse_csv(csv_file)
    
    # Create enhanced output with instance details
    output = {
        'pricing': pricing_data,
        'instanceDetails': instance_details
    }
    
    print(f"\nWriting to {output_file}...")
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2)
    
    print(f"\nDone! Generated pricing data for {len(pricing_data)} instance types.")
    print(f"\nSample regions found:")
    all_regions = set()
    for instance_data in pricing_data.values():
        all_regions.update(instance_data.keys())
    for region in sorted(all_regions):
        print(f"  - {region}")

if __name__ == '__main__':
    main()

