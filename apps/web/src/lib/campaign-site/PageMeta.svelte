<!--
	A page's title and description, for the browser tab and for link previews (LinkedIn,
	WhatsApp, Slack and others read og: and twitter: tags). The tags every page shares, its
	address, the preview picture and the site's name, are in the root layout.
-->
<script lang="ts">
	let { title, description }: { title: string; description?: string } = $props();

	/** Previews show about two lines: a long description is cut at a word, with an ellipsis. */
	const short = $derived.by(() => {
		if (!description) return undefined;
		const text = description.replace(/\s+/g, ' ').trim();
		if (text.length <= 200) return text;
		return `${text.slice(0, 200).replace(/\s+\S*$/, '')}…`;
	});
</script>

<svelte:head>
	<title>{title}</title>
	<meta property="og:title" content={title} />
	<meta name="twitter:title" content={title} />
	{#if short}
		<meta name="description" content={short} />
		<meta property="og:description" content={short} />
		<meta name="twitter:description" content={short} />
	{/if}
</svelte:head>
