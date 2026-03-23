export default function Login() {
    const loginMicrosoft = () => {
        window.location.href = "/auth/microsoft";
    };

    return (
        <button
            onClick={loginMicrosoft}
            className="bg-blue-600 text-white px-4 py-2 rounded"
        >
            Iniciar sesión con Microsoft
        </button>
    );
}
