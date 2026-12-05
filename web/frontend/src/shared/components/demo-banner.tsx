import { Box, HStack, Text } from '@chakra-ui/react'
import { ArrowUpRight, Info } from 'lucide-react'
import { DEMO_BAR_HEIGHT, IS_DEMO, RUN_LOCALLY_URL } from '@/shared/utils/demo'

/** Above every page of the online demo: it only replays recorded runs, and the full app runs locally. */
export function DemoBanner() {
  if (!IS_DEMO) return null
  return (
    <HStack role="note" aria-label="About this demo" h={DEMO_BAR_HEIGHT} px="4" gap="2" justify="center" bg="#F2B544" color="#05231C"
      textStyle="sm" whiteSpace="nowrap" overflow="hidden">
      <Info size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
      <Text truncate>
        <Text as="span" fontWeight="semibold">Demo for display only.</Text>
        <Text as="span" hideBelow="md"> It replays recorded runs, so it can't protect new data. To use the full application,</Text>
        <Text as="span" hideFrom="md"> Full app:</Text>
        {' '}
        <Box asChild fontWeight="semibold" textDecoration="underline" textUnderlineOffset="3px">
          <a href={RUN_LOCALLY_URL} target="_blank" rel="noreferrer">
            run it locally<ArrowUpRight size={14} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px' }} />
          </a>
        </Box>
      </Text>
    </HStack>
  )
}
