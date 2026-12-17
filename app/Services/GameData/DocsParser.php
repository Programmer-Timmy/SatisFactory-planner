<?php

namespace App\Services\GameData;

use InvalidArgumentException;

class DocsParser
{
    private const ITEM_CLASSES = [
        'FGItemDescriptor', 'FGItemDescriptorBiomass', 'FGItemDescriptorNuclearFuel', 'FGResourceDescriptor',
        'FGAmmoTypeSpreadshot', 'FGAmmoTypeProjectile', 'FGAmmoTypeInstantHit', 'FGPowerShardDescriptor',
        'FGItemDescriptorPowerBoosterFuel',
    ];

    private const BUILDING_CLASSES = [
        'FGBuildableResourceExtractor', 'FGBuildableManufacturer', 'FGBuildableManufacturerVariablePower',
        'FGBuildableGeneratorNuclear', 'FGBuildableGeneratorFuel', 'FGBuildableWaterPump', 'FGBuildablePortal',
        'FGBuildablePortalSatellite', 'FGBuildablePowerBooster', 'FGBuildablePipelinePump', 'FGBuildableResourceSink', 'FGPipeHyperStart',
        'FGBuildableFrackingActivator', 'FGBuildableFrackingExtractor', 'FGBuildableDroneStation', 'FGBuildableTrainPlatformCargo', 'FGBuildableRailroadStation',
        'FGBuildableDockingStation', 'FGBuildableJumppad', 'FGBuildableRadarTower', 'FGBuildableLightSource', 'FGBuildableFloodlight',
        'FGBuildableElevator',
    ];

    /**
     * @return array{items: array, buildings: array, recipes: array}
     */
    public function parseFile(string $path): array
    {
        $raw = file_get_contents($path);

        if (str_starts_with($raw, "\xFF\xFE")) {
            $raw = mb_convert_encoding(substr($raw, 2), 'UTF-8', 'UTF-16LE');
        }

        return $this->parse(json_decode($raw, true, flags: JSON_THROW_ON_ERROR));
    }

    public function parse(array $docs): array
    {
        $classesByNative = [];
        foreach ($docs as $entry) {
            if (! isset($entry['NativeClass'], $entry['Classes'])) {
                throw new InvalidArgumentException('Invalid Docs data structure');
            }
            $classesByNative[$this->nativeClass($entry['NativeClass'])] = $entry['Classes'];
        }

        $items = [];
        foreach (self::ITEM_CLASSES as $native) {
            foreach ($classesByNative[$native] ?? [] as $class) {
                if ($this->isExcluded($class)) {
                    continue;
                }
                $items[$class['ClassName']] = [
                    'class_name' => $class['ClassName'],
                    'name' => $class['mDisplayName'],
                    'form' => $class['mForm'],
                    'description' => trim(preg_replace('/\s+/', ' ', $class['mDescription'] ?? '')),
                    'stack_size' => (int) ($class['mCachedStackSize'] ?? 0),
                    'sink_points' => (int) ($class['mResourceSinkPoints'] ?? 0),
                    'energy' => (float) ($class['mEnergyValue'] ?? 0),
                ];
            }
        }

        $resources = array_column($classesByNative['FGResourceDescriptor'] ?? [], 'ClassName');
        $buildings = [];
        foreach (self::BUILDING_CLASSES as $native) {
            foreach ($classesByNative[$native] ?? [] as $class) {
                if ($this->isExcluded($class)) {
                    continue;
                }
                $buildings[$class['ClassName']] = [
                    'class_name' => $class['ClassName'],
                    'name' => $class['mDisplayName'],
                    'power_used' => (float) ($class['mEstimatedMaximumPowerConsumption'] ?? $class['mPowerConsumption'] ?? 0),
                    'power_generation' => (float) ($class['mBasePowerProduction'] ?? $class['mPowerProduction'] ?? 0),
                    'extraction_rate' => $this->extractionRate($class),
                    'extracts' => $this->extracts($class, $items, $resources),
                    'somersloop_slots' => $this->somersloopSlots($class),
                    'can_overclock' => ($class['mCanChangePotential'] ?? 'True') !== 'False',
                ];
            }
        }

        $variablePower = array_flip(array_column($classesByNative['FGBuildableManufacturerVariablePower'] ?? [], 'ClassName'));
        $recipes = [];
        foreach ($classesByNative['FGRecipe'] ?? [] as $class) {
            if ($this->isExcluded($class)) {
                continue;
            }
            foreach ($this->buildingClasses($class['mProducedIn']) as $buildingClass) {
                if (! isset($buildings[$buildingClass])) {
                    continue;
                }
                $recipe = $this->recipe($class, $buildingClass, $items);
                if ($recipe) {
                    if (! isset($variablePower[$buildingClass])) {
                        $recipe['power_used'] = null;
                    }
                    $recipes[] = $recipe;
                }
            }
        }

        $makes = array_flip(array_column($recipes, 'building'));
        $buildings = array_map(fn (array $building) => [
            ...$building,
            'can_overclock' => $building['can_overclock'] && (isset($makes[$building['class_name']]) || $building['extracts'] || $building['power_generation'] > 0),
        ], $buildings);

        return ['items' => array_values($items), 'buildings' => array_values($buildings), 'recipes' => $recipes];
    }

    private function recipe(array $class, string $buildingClass, array $items): ?array
    {
        $minutes = (float) $class['mManufactoringDuration'] / 60;
        $products = $this->amounts($class['mProduct'], $items, $minutes);

        if (! $minutes || ! $products) {
            return null;
        }

        $name = $class['mDisplayName'];
        $factor = (float) ($class['mVariablePowerConsumptionFactor'] ?? 0);
        $isAlternate = str_starts_with($name, 'Alternate: ');
        if ($isAlternate) {
            $name = substr($name, 11).' (Alternate)';
        }

        return [
            'class_name' => $class['ClassName'],
            'name' => $name,
            'is_alternate' => $isAlternate,
            'building' => $buildingClass,
            'power_used' => $factor > 1 ? (float) $class['mVariablePowerConsumptionConstant'] + $factor / 2 : null,
            'ingredients' => $this->amounts($class['mIngredients'], $items, $minutes),
            'products' => $products,
        ];
    }

    /**
     * @return array<int, array{item: string, amount_per_min: float}>
     */
    private function amounts(string $list, array $items, float $minutes): array
    {
        preg_match_all('/\.(Desc_\w+_C)\'",Amount=(\d+)/', $list, $matches, PREG_SET_ORDER);

        $result = [];
        foreach ($matches as [, $itemClass, $amount]) {
            if (! isset($items[$itemClass])) {
                continue;
            }
            $isFluid = in_array($items[$itemClass]['form'], ['RF_LIQUID', 'RF_GAS'], true);
            $result[] = ['item' => $itemClass, 'amount_per_min' => ($isFluid ? $amount / 1000 : $amount) / $minutes];
        }

        return $result;
    }

    /**
     * @return string[]
     */
    private function buildingClasses(string $producedIn): array
    {
        preg_match_all('/Build_[^\/]+_C/', $producedIn, $matches);

        return array_map(fn (string $match) => explode('.', $match)[1], $matches[0]);
    }

    private function extracts(array $class, array $items, array $resources): array
    {
        if (! isset($class['mAllowedResourceForms'])) {
            return [];
        }
        preg_match_all('/\.(Desc_\w+_C)\'/', $class['mAllowedResources'] ?? '', $matches);
        if ($matches[1]) {
            return array_values(array_intersect($matches[1], array_keys($items)));
        }

        return array_values(array_filter(
            $resources,
            fn (string $name) => isset($items[$name]) && str_contains($class['mAllowedResourceForms'], $items[$name]['form']),
        ));
    }

    private function somersloopSlots(array $class): int
    {
        $slots = (int) ($class['mProductionShardSlotSize'] ?? 0);

        return $slots === 0 && $class['ClassName'] === 'Build_SmelterMk1_C' ? 1 : $slots;
    }

    private function extractionRate(array $class): float
    {
        if (! isset($class['mExtractCycleTime'])) {
            return 0;
        }
        $perMinute = (float) $class['mItemsPerCycle'] / (float) $class['mExtractCycleTime'] * 60;

        return str_contains($class['mAllowedResourceForms'], 'RF_SOLID') ? $perMinute : $perMinute / 1000;
    }

    private function nativeClass(string $value): string
    {
        $parts = explode('.', $value);

        if (count($parts) < 3) {
            throw new InvalidArgumentException('Invalid Docs NativeClass value');
        }

        return str_replace("'", '', $parts[2]);
    }

    private function isExcluded(array $class): bool
    {
        return (bool) preg_match('/FICSMAS.*Data.*Cartridge.*Day.*\d+|Data.*Cartridge.*Day.*\d+.*FICSMAS/i', $class['ClassName'] ?? '')
            || (bool) preg_match('/^FICSMAS Data Cartridge Day \d+$/i', trim($class['mDisplayName'] ?? ''));
    }
}
