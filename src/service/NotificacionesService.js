// Sin variable: el servicio local. Con VITE_NOTIFICACIONES_URL vacía (detrás del gateway), el mismo origen
const notificacionesUrl =
	import.meta.env.VITE_NOTIFICACIONES_URL ?? "http://localhost:3006";
const base = `${notificacionesUrl}/NotificacionesBiblioTK`;

// QR que abre la app del celular (lo genera el servicio con la IP del computador en la red local)
export const qrMovilUrl = `${base}/movil/qr.svg`;

// La misma dirección en texto, para escribirla a mano si no hay cámara
export async function obtenerUrlMovil() {
	const response = await fetch(`${base}/movil`, { cache: "no-store" });

	if (!response.ok) {
		throw new Error("El servicio de notificaciones no respondió.");
	}

	const { url } = await response.json();
	return url;
}
