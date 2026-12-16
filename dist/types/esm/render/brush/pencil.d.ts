import type { PencilSettings } from '../../brush/settings.js';
import { type RawSample } from '../../brush/stroke-input.js';
import type { PixelRect } from '../../input/policy.js';
import { type Surface } from '../surface.js';
import { type BrushEngine } from './engine.js';
/**
 * 紙の凹凸に応じたかすれのある線を描く。濃さのマップ(PencilCoverage)に積み上げた濃さを、
 * 描画色の濃さとしてレイヤーに重ねる
 */
export declare class PencilEngine implements BrushEngine {
    #private;
    constructor(opts: {
        layer: Surface;
        backup: Surface;
        color: string;
        lineWidth: number;
        settings: PencilSettings;
        clip?: Path2D | null;
    });
    add(samples: readonly RawSample[]): void;
    end(up: RawSample | null): void;
    dirtyRect(): PixelRect | null;
}
