"use client";

import {
  ACCESSORIES,
  ACCESSORY_COLORS,
  BELLY_COLORS,
  FUR_COLORS,
  SHIRT_COLORS,
} from "@/lib/constants";
import type { TeddyConfig } from "@/lib/types";
import { sounds } from "@/lib/sound";

export function ColorRow({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: { name: string; value: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="label">{label}</p>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => (
          <button
            key={c.value}
            title={c.name}
            onClick={() => {
              onChange(c.value);
              sounds.pop();
            }}
            className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
              value === c.value ? "border-night scale-110 shadow-md" : "border-white/70"
            }`}
            style={{ backgroundColor: c.value }}
          />
        ))}
      </div>
    </div>
  );
}

export function BearEditor({
  title,
  config,
  onChange,
}: {
  title: string;
  config: TeddyConfig;
  onChange: (patch: Partial<TeddyConfig>) => void;
}) {
  return (
    <div className="card space-y-4">
      <h3 className="text-base font-extrabold">{title}</h3>
      <div>
        <label className="label">Нэр</label>
        <input
          className="input"
          value={config.name}
          maxLength={16}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="Мишка нэр"
        />
      </div>
      <ColorRow label="Үс (fur)" colors={FUR_COLORS} value={config.furColor} onChange={(v) => onChange({ furColor: v })} />
      <ColorRow label="Хэвлий" colors={BELLY_COLORS} value={config.bellyColor} onChange={(v) => onChange({ bellyColor: v })} />
      <ColorRow label="Хувцас" colors={SHIRT_COLORS} value={config.shirtColor} onChange={(v) => onChange({ shirtColor: v })} />
      <div>
        <p className="label">Дагалдах зүйл</p>
        <div className="flex flex-wrap gap-2">
          {ACCESSORIES.map((a) => (
            <button
              key={a}
              onClick={() => {
                onChange({ accessory: a });
                sounds.click();
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize transition-all ${
                config.accessory === a
                  ? "bg-night text-cream shadow"
                  : "bg-white/60 text-night/70 hover:bg-white"
              }`}
            >
              {a === "none" ? "Байхгүй" : a}
            </button>
          ))}
        </div>
      </div>
      {config.accessory !== "none" && (
        <ColorRow
          label="Дагадах өнгө"
          colors={ACCESSORY_COLORS}
          value={config.accessoryColor}
          onChange={(v) => onChange({ accessoryColor: v })}
        />
      )}
    </div>
  );
}
