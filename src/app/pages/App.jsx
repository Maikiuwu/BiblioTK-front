import { lazy, Suspense, useEffect, useState } from "react";
import {
	Navigate,
	Route,
	Routes,
	useNavigate,
	useSearchParams,
} from "react-router-dom";

import { getCurrentSession } from "../../service/LoginService";

import Landing from "./Landing.jsx";
import Login from "./Login.jsx";

// La landing y el login llegan en el paquete inicial; el catálogo y el registro (con Zod) se descargan aparte
const cargarCatalogo = () => import("./Catalogo.jsx");
const cargarRegister = () => import("./Register.jsx");

const Catalogo = lazy(cargarCatalogo);
const Register = lazy(cargarRegister);

// Motivo con el que otra app redirige acá tras un window.location.assign
// (no se puede pasar estado de React entre apps distintas, solo la URL)
const MOTIVO_MENSAJES = {
	sesion_expirada: "Tu sesión finalizó. Inicia sesión nuevamente.",
	sin_permiso: "No tienes permiso para acceder a esa sección con esta cuenta.",
	cuenta_eliminada:
		"Tu cuenta fue eliminada. Gracias por haber sido parte de BiblioTK.",
};

function AppContent() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const [sessionMessage, setSessionMessage] = useState(
		() => MOTIVO_MENSAJES[searchParams.get("motivo")] ?? "",
	);

	useEffect(() => {
		// Con la primera pantalla lista, el catálogo y el registro se bajan cuando el navegador queda libre
		const precargar = () => {
			cargarCatalogo();
			cargarRegister();
		};

		if ("requestIdleCallback" in window) {
			requestIdleCallback(precargar);
		} else {
			setTimeout(precargar, 200);
		}
	}, []);

	// Devuelve true si ya se está yendo a la app de la cuenta: el botón sigue cargando hasta que cambie la página
	async function handleLoginSuccess(destinoLogin) {
		try {
			// El servidor decide a qué app va cada cuenta y solo devuelve esa URL: el rol no llega al front.
			// /Sesion queda de respaldo por si el login no la trae
			const destino = destinoLogin ?? (await getCurrentSession())?.destino;

			if (!destino) throw new Error("Sesión sin destino");

			window.location.assign(destino);
			return true;
		} catch {
			setSessionMessage("No se pudo validar la sesión. Intenta nuevamente.");
			navigate("/login", { replace: true });
			return false;
		}
	}

	return (
		<Suspense fallback={null}>
			<Routes>
				<Route path="/" element={<Landing />} />
				<Route path="/catalogo" element={<Catalogo />} />
				<Route
					path="/login"
					element={
						<Login
							onLogin={handleLoginSuccess}
							onRegister={() => navigate("/register")}
							sessionMessage={sessionMessage}
						/>
					}
				/>
				<Route
					path="/register"
					element={
						<Register
							onBack={() => navigate("/login")}
							onLogin={handleLoginSuccess}
							sessionMessage={sessionMessage}
						/>
					}
				/>
				<Route path="*" element={<Navigate to="/" replace />} />
			</Routes>
		</Suspense>
	);
}

function App() {
	return <AppContent />;
}

export default App;
