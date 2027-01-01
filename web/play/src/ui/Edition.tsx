/** Which version of the game this is: the one in package.json (next.config.ts). */
export const Edition = () => <p className="edition">Exoverse v{process.env.NEXT_PUBLIC_VERSION}</p>
