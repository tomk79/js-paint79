import type { GPenSettings } from '../../brush/settings.js';
import { type RawSample } from '../../brush/stroke-input.js';
import type { PixelRect } from '../../input/policy.js';
import { type Surface } from '../surface.js';
import { type BrushEngine } from './engine.js';
/**
 * 輪郭のくっきりした線を、各点の円と、隣り合う円の共通外接線でできる四角形を合わせた図形として描く。
 * 図形は作業用の canvas(型)に不透明で塗り、描画色は重ねるときに 1 回だけ塗る。レイヤーへは
 * 濃さの最大値で一様に重ねる。1 本のストロークの中で線が重なっても、濃くならないようにするため
 * (描画色が半透明の場合に、図形ごとに描画色で塗ると、重なった所の透明度が積み重なる)
 */
export declare class GPenEngine implements BrushEngine {
    #private;
    constructor(opts: {
        layer: Surface;
        backup: Surface;
        color: string;
        lineWidth: number;
        settings: GPenSettings;
        clip?: Path2D | null;
    });
    add(samples: readonly RawSample[]): void;
    end(up: RawSample | null): void;
    dirtyRect(): PixelRect | null;
}
