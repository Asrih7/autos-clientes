export function dateToIso(date: Date): string;
export function dateToIso(date?: Date | null): string | undefined;
export function dateToIso(
    date?: Date | null,
): string | undefined {
    if (!date) {
        return undefined;
    }

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1,
    ).padStart(2, '0');

    const day = String(
        date.getDate(),
    ).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export function isoToDate(
    iso?: string | null,
): Date | null {
    if (!iso) {
        return null;
    }

    const parts = iso.split('T')[0].split('-');

    if (parts.length !== 3) {
        return null;
    }

    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);

    const date = new Date(year, month, day);

    return Number.isNaN(date.getTime())
        ? null
        : date;
}

/**
 * Generically parses a varied layout date string (DD/MM/YYYY, MM/DD/YYYY, or YYYY-MM-DD)
 * and normalizes it into a standard ISO format string (YYYY-MM-DD).
 */
export function parseToIso(dateStr?: string | null): string | undefined {
	if (!dateStr || typeof dateStr !== 'string') {
		return undefined;
	}

	const cleanStr = dateStr.replace(/[./\s]/g, '-').trim();
	const parts = cleanStr.split('-');

	if (parts.length !== 3) {
		return undefined;
	}

	let year = '';
	let month = '';
	let day = '';

	// Scenario A: First part is a 4-digit Year (e.g., YYYY-MM-DD)
	if (parts[0].length === 4) {
		year = parts[0];
		month = parts[1].padStart(2, '0');
		day = parts[2].padStart(2, '0');
	} 
	// Scenario B: Last part is a 4-digit Year (e.g., DD-MM-YYYY or MM-DD-YYYY)
	else if (parts[2].length === 4) {
		year = parts[2];
		
		const first = parseInt(parts[0], 10);
		const second = parseInt(parts[1], 10);

		// Fallback check: If the first number is > 12, it must be the Day (European/Spanish layout)
		if (first > 12) {
			day = parts[0].padStart(2, '0');
			month = parts[1].padStart(2, '0');
		} 
		// Fallback check: If the second number is > 12, it must be the Day (US layout)
		else if (second > 12) {
			month = parts[0].padStart(2, '0');
			day = parts[1].padStart(2, '0');
		} 
		// Ambiguous numbers case (e.g., 05-09-2006)
		else {
			day = parts[0].padStart(2, '0');
			month = parts[1].padStart(2, '0');
		}
	} else {
		return undefined;
	}

	if (isNaN(Number(year)) || isNaN(Number(month)) || isNaN(Number(day))) {
		return undefined;
	}

	return `${year}-${month}-${day}`;
}

/**
 * Converts a standard ISO date string (YYYY-MM-DD) back to a Spanish format string (DD/MM/YYYY).
 * Safely returns an empty string if the input format is invalid.
 */
export function isoToEs(isoStr?: string | null): string {
	if (!isoStr || typeof isoStr !== 'string') {
		return '';
	}

	const cleanStr = isoStr.split('T')[0];
	const parts = cleanStr.split('-');

	if (parts.length !== 3) {
		return '';
	}

	const year = parts[0];
	const month = parts[1];
	const day = parts[2];

	return `${day}/${month}/${year}`;
}

export function addOneYear(fechaStr: string): string {
    if (!fechaStr) return "";

    const [year, month, day] = fechaStr.split('-').map(Number);

    const fecha = new Date(year, month - 1, day);
    fecha.setFullYear(fecha.getFullYear() + 1);

    const nuevaFechaStr = [
        fecha.getFullYear(),
        String(fecha.getMonth() + 1).padStart(2, '0'),
        String(fecha.getDate()).padStart(2, '0'),
    ].join('-');

    return (nuevaFechaStr);
}