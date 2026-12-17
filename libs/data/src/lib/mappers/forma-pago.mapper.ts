import { FormaPagoDto } from '../dtos/forma-pago.dto';
import { FormasPago } from '../models/forma-pago.model';

export function mapToFormasPago(dto: FormaPagoDto[]): FormasPago {
	const opciones = (tipo: FormaPagoDto['tipo']) =>
		dto
			.find((item) => item.tipo === tipo)
			?.opciones.filter((item) => Boolean(item.codigo) && Boolean(item.descripcion))
			.map(({ codigo, descripcion }) => ({ codigo, descripcion })) ?? [];

	return { primerRecibo: opciones('primerRecibo'), sucesivos: opciones('sucesivos') };
}
