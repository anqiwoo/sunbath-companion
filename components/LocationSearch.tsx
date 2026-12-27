"use client";

import { useState, useEffect, useRef } from "react";
import { Search, MapPin, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { searchLocations, GeoResult } from "@/lib/weather";

interface LocationSearchProps {
  value: GeoResult;
  onChange: (location: GeoResult) => void;
}

export function LocationSearch({ value, onChange }: LocationSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value.name || "San Jose, CA");
  const [results, setResults] = useState<GeoResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      if (!query.trim()) return;
      setLoading(true);
      setError("");
      try {
        const data = await searchLocations(query);
        setResults(data);
      } catch (e) {
        setError("Could not search locations");
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, open]);

  const handleSelect = (loc: GeoResult) => {
    const display = [loc.name, loc.admin1, loc.country].filter(Boolean).join(", ");
    setQuery(display);
    onChange(loc);
    setOpen(false);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc: GeoResult = {
          id: -1,
          name: "My Location",
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setQuery("My Location");
        onChange(loc);
        setOpen(false);
        setLoading(false);
      },
      () => {
        setError("Could not get your location");
        setLoading(false);
      }
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="w-full justify-between bg-white border border-amber-100 shadow-sm hover:shadow-md hover:border-amber-200 text-slate-700 h-12 px-4 rounded-2xl inline-flex items-center gap-2 font-extrabold transition-all">
        <span className="flex items-center gap-2 truncate">
          <MapPin className="h-4 w-4 text-amber-400 shrink-0" />
          <span className="truncate">{query}</span>
        </span>
        <Search className="h-4 w-4 text-amber-300 shrink-0" />
      </PopoverTrigger>
      <PopoverContent className="w-[min(420px,calc(100vw-2rem))] p-0" align="start">
        <Command shouldFilter={false}>
          <div className="flex items-center border-b px-3 py-2 gap-2">
            <Search className="h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search city, neighborhood..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="border-0 shadow-none focus-visible:ring-0 h-9 px-0"
              autoFocus
            />
            {loading && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
          </div>
          <CommandList className="max-h-[320px]">
            {error && (
              <div className="px-3 py-2 text-sm text-rose-500">{error}</div>
            )}
            <CommandEmpty>
              <div className="px-3 py-4 text-center text-sm text-slate-500">
                {loading ? "Searching..." : "Type a city name to search"}
              </div>
            </CommandEmpty>
            <CommandGroup>
              {results.map((loc) => {
                const display = [loc.name, loc.admin1, loc.country]
                  .filter(Boolean)
                  .join(", ");
                return (
                  <CommandItem
                    key={loc.id}
                    value={`${loc.id}`}
                    onSelect={() => handleSelect(loc)}
                    className="cursor-pointer"
                  >
                    <MapPin className="mr-2 h-4 w-4 text-amber-500 shrink-0" />
                    <span className="truncate">{display}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandGroup>
              <CommandItem onSelect={handleUseCurrentLocation} className="cursor-pointer">
                <MapPin className="mr-2 h-4 w-4 text-emerald-500 shrink-0" />
                Use my current location
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
