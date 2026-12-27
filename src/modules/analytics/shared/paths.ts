/** Whether a page belongs to one of the assigned addresses: itself or anything below it. "/" is only the home page. */
export const inPaths = (paths: string[], path: string) => paths.some((own) => path === own || (own !== "/" && path.startsWith(`${own}/`)));
