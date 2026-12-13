type BootstrapIconName = "leaf" | "chat-square-text" | "journal-text" | "plug" | "sliders2";

// Bootstrap Icons v1.13.2, MIT. Original SVGs and license: /icons/bootstrap/.
export function BootstrapIcon({ name, size = 20, className = "" }: {
    name: BootstrapIconName;
    size?: number;
    className?: string;
}) {
    return <svg className={`bootstrap-icon ${className}`.trim()} width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><use href={`/icons/bootstrap/sprite.svg#${name}`} /></svg>;
}
