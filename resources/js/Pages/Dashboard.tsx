export default function Dashboard({ auth }) {
    const user = auth?.user;

    return (
        <div>
            {user ? (
                <>
                    <h1>Bienvenido, {user.name}</h1>
                    <p>Email: {user.email}</p>
                    {/* <img src={user.avatar} width={80} /> */}
                    <p>Department: {user.department}</p>
                    <p>Job Title: {user.job_title}</p>

                </>
            ) : (
                <p>No hay usuario autenticado.</p>
            )}
        </div>
    );
}
