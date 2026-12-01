<script lang="ts">
	import { parseMarkdownBlocks, type InlineToken } from '../../utils/markdown';

	interface Props {
		content: string;
	}

	let { content }: Props = $props();

	let blocks = $derived(parseMarkdownBlocks(content));
</script>

{#snippet renderInline(tokens: InlineToken[])}
	{#each tokens as tok, idx (idx)}
		{#if tok.type === 'bold'}
			<strong class="font-semibold text-on-surface">{tok.value}</strong>
		{:else if tok.type === 'italic'}
			<em class="italic text-on-surface/90">{tok.value}</em>
		{:else if tok.type === 'code'}
			<code
				class="px-1.5 py-0.5 mx-0.5 rounded bg-surface-container text-secondary font-code-num text-[0.82em] font-medium border border-outline-variant/20"
			>
				{tok.value}
			</code>
		{:else if tok.type === 'link'}
			<a
				href={tok.href}
				target="_blank"
				rel="noopener noreferrer"
				class="text-secondary underline decoration-secondary/40 hover:decoration-secondary font-medium transition-colors"
			>
				{tok.label}
			</a>
		{:else}
			{tok.value}
		{/if}
	{/each}
{/snippet}

<div class="flex flex-col gap-2.5 text-[13.5px] leading-relaxed text-on-surface break-words">
	{#each blocks as block, bIdx (bIdx)}
		{#if block.type === 'heading'}
			{#if block.level === 1 || block.level === 2}
				<h3
					class="text-[14.5px] font-bold text-primary dark:text-secondary-fixed tracking-tight pt-1 pb-1 border-b border-outline-variant/20 flex items-center gap-1.5"
				>
					<span class="w-1.5 h-4 rounded-full bg-secondary shrink-0"></span>
					<span>{@render renderInline(block.tokens)}</span>
				</h3>
			{:else}
				<h4 class="text-[13.5px] font-bold text-on-surface pt-0.5 flex items-center gap-1.5">
					<span class="w-1.5 h-1.5 rounded-full bg-secondary/80 shrink-0"></span>
					<span>{@render renderInline(block.tokens)}</span>
				</h4>
			{/if}
		{:else if block.type === 'paragraph'}
			<p class="text-on-surface/95">
				{@render renderInline(block.tokens)}
			</p>
		{:else if block.type === 'list'}
			{#if block.ordered}
				<ol class="flex flex-col gap-1.5 pl-1">
					{#each block.items as item, itemIdx (itemIdx)}
						<li class="flex items-start gap-2">
							<span
								class="mt-0.5 min-w-[20px] h-5 px-1 rounded-md bg-secondary/15 text-secondary font-code-num text-[11px] font-bold flex items-center justify-center shrink-0"
							>
								{itemIdx + 1}
							</span>
							<span class="flex-1 text-on-surface/95">{@render renderInline(item)}</span>
						</li>
					{/each}
				</ol>
			{:else}
				<ul class="flex flex-col gap-1.5 pl-1">
					{#each block.items as item, itemIdx (itemIdx)}
						<li class="flex items-start gap-2">
							<span class="mt-2 w-1.5 h-1.5 rounded-full bg-secondary shrink-0"></span>
							<span class="flex-1 text-on-surface/95">{@render renderInline(item)}</span>
						</li>
					{/each}
				</ul>
			{/if}
		{:else if block.type === 'table'}
			<div class="overflow-x-auto rounded-lg border border-outline-variant/30 bg-surface-container-low/40 my-0.5">
				<table class="w-full text-left border-collapse text-xs">
					<thead>
						<tr class="bg-surface-container/80 border-b border-outline-variant/30">
							{#each block.headers as header, hIdx (hIdx)}
								<th class="px-2.5 py-2 font-semibold text-on-surface whitespace-nowrap">
									{@render renderInline(header)}
								</th>
							{/each}
						</tr>
					</thead>
					<tbody class="divide-y divide-outline-variant/20">
						{#each block.rows as row, rIdx (rIdx)}
							<tr class="hover:bg-surface-container/40 transition-colors">
								{#each row as cell, cIdx (cIdx)}
									<td class="px-2.5 py-1.5 text-on-surface/90 align-top">
										{@render renderInline(cell)}
									</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else if block.type === 'blockquote'}
			<div
				class="rounded-lg px-3 py-2 border-l-[3px] flex flex-col gap-1 text-[13px] {block.tone === 'warning'
					? 'bg-amber-50/90 dark:bg-amber-950/50 border-amber-500 text-amber-950 dark:text-amber-100'
					: block.tone === 'success'
						? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-500 text-emerald-950 dark:text-emerald-100'
						: 'bg-surface-container-low/90 border-secondary text-on-surface'}"
			>
				{#each block.lines as lineTokens, lIdx (lIdx)}
					<p>{@render renderInline(lineTokens)}</p>
				{/each}
			</div>
		{:else if block.type === 'code'}
			<div class="rounded-lg overflow-hidden border border-outline-variant/30 bg-slate-900 text-slate-100 my-0.5">
				{#if block.language}
					<div class="px-3 py-1 bg-slate-800/90 text-[10px] font-code-num uppercase tracking-wider text-slate-300 border-b border-slate-700/70">
						{block.language}
					</div>
				{/if}
				<pre class="p-3 overflow-x-auto text-xs font-code-num leading-relaxed"><code>{block.content}</code></pre>
			</div>
		{:else if block.type === 'hr'}
			<hr class="border-0 border-t border-outline-variant/25 my-1" />
		{/if}
	{/each}
</div>
