import type { WatercolorSettings } from '../../brush/settings.js';
import type { RawSample } from '../../brush/stroke-input.js';
import type { PixelRect } from '../../input/policy.js';
import { type Surface } from '../surface.js';
import type { BrushEngine } from './engine.js';
/** 水彩。計算は WatercolorStroke で行い、表示が変わった範囲をレイヤーに書き出す */
export declare class WatercolorEngine implements BrushEngine {
    #private;
    constructor(opts: {
        layer: Surface;
        backup: Surface;
        color: string;
        lineWidth: number;
        settings: WatercolorSettings;
        pen: boolean;
        clip?: Path2D | null;
    });
    add(samples: readonly RawSample[]): void;
    end(up: RawSample | null): void;
    dirtyRect(): PixelRect | null;
    isDrying(): boolean;
    advance(now: number): void;
    dryAll(): void;
}
