import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import StoreProvider from "./StoreProvider";

const inter = localFont({
	src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
	weight: "100 900",
	variable: "--font-inter",
});

const commitMono = localFont({
	src: "../node_modules/@fontsource/commit-mono/files/commit-mono-latin-400-normal.woff2",
	weight: "400",
	variable: "--font-commit-mono",
});

const doto = localFont({
	src: "../node_modules/@fontsource-variable/doto/files/doto-latin-wght-normal.woff2",
	weight: "100 900",
	variable: "--font-doto",
});

export const metadata: Metadata = {
	title: "Rinthloader",
	description: "Amazing tool to download mods from Modrinth",
};

export const viewport: Viewport = {
	themeColor: "#0c0d0e",
	colorScheme: "dark",
	viewportFit: "cover",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en">
			<body
				className={`${inter.variable} ${commitMono.variable} ${doto.variable} font-sans antialiased`}
			>
				<StoreProvider>{children}</StoreProvider>
			</body>
		</html>
	);
}
