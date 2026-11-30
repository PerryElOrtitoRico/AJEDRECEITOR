// Una pasada de la red de Maia-2 con onnxruntime. Separado del Worker para poder testearlo en Node.
import type { InferenceSession, Tensor } from 'onnxruntime-web';

export interface PedidoMaia {
	planos: Float32Array; // codificar(fen)
	eloPropio: number; // tramo (eloCategoria) de quien mueve
	eloRival: number;
}

export interface RespuestaMaia {
	logits: Float32Array; // 1880, en el orden de JUGADAS_MAIA
	valor: number; // crudo; probGanarQuienMueve lo pasa a 0..1
}

export async function correr(sesion: InferenceSession, T: typeof Tensor, p: PedidoMaia): Promise<RespuestaMaia> {
	const out = await sesion.run({
		boards: new T('float32', p.planos, [1, 18, 8, 8]),
		elo_self: new T('int64', BigInt64Array.of(BigInt(p.eloPropio)), [1]),
		elo_oppo: new T('int64', BigInt64Array.of(BigInt(p.eloRival)), [1]),
	});
	const logits = out.logits_move?.data as Float32Array | undefined;
	const valor = (out.logits_value?.data as Float32Array | undefined)?.[0];
	if (!logits || logits.length !== 1880 || valor === undefined) throw new Error('Salida inesperada del modelo de Maia');
	return { logits, valor };
}
