export default function Dashboard({ auth }) {
    const user = auth;

    return (
        <div>
            {user ? (
                <>
                    <h1>Bienvenido, {user.name}</h1>

                    <div>ID: {user.id}</div>
                    <div>Email: {user.email}</div>
                    <div>Source: {user.status}</div>
                    <div>External ID: {user.external_user_id}</div>
                    <div>Nombre: {user.name}</div>
                    <div>Apellido 1: {user.last_name_1}</div>
                    <div>Apellido 2: {user.last_name_2}</div>
                    <div>DNI: {user.dni}</div>
                    <div>Fecha nacimiento: {user.birthdate}</div>
                </>
            ) : (
                <p>No hay usuario autenticado.</p>
            )}
        </div>
    );
}
