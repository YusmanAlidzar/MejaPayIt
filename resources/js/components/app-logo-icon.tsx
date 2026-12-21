import { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M20 6.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6ZM8 23.2C8 16.573 13.373 11.2 20 11.2c6.627 0 12 5.373 12 12H8Zm7.5-5.4a1.15 1.15 0 0 1 1.62 0l1.78 1.78 3.98-3.98a1.15 1.15 0 1 1 1.62 1.62l-4.79 4.79a1.15 1.15 0 0 1-1.62 0l-2.59-2.59a1.15 1.15 0 0 1 0-1.62ZM5 25.7a1.5 1.5 0 0 1 1.5-1.5h27a1.5 1.5 0 0 1 0 3h-27A1.5 1.5 0 0 1 5 25.7Zm5.5 1.5h3l-1.8 6.3a1.3 1.3 0 0 1-2.5-.7l1.3-5.6Zm16 0h3l1.3 5.6a1.3 1.3 0 0 1-2.5.7l-1.8-6.3Z"
            />
        </svg>
    );
}
