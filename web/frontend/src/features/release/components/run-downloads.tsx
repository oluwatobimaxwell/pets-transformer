import { Box, Button, HStack, Text } from '@chakra-ui/react'
import { Download, FileArchive } from 'lucide-react'
import { IS_DEMO, RUN_LOCALLY_URL } from '@/shared/utils/demo'
import { downloadUrl } from '../utils/run-links'

interface RunDownloadsProps {
  runId: string
  hasRelease: boolean
}

/** Only the release and the evidence can leave the machine. Row maps and keys are never offered. */
export function RunDownloads({ runId, hasRelease }: RunDownloadsProps) {
  if (IS_DEMO) {
    return (
      <Text textStyle="sm" color="fg.muted" maxW="44ch">
        The online demo has no files to download.{' '}
        <Box asChild color="accent.fg" textDecoration="underline"><a href={RUN_LOCALLY_URL} target="_blank" rel="noreferrer">Run it locally</a></Box>
        {' '}to download the protected data and its evidence.
      </Text>
    )
  }
  return (
    <HStack gap="2" flexWrap="wrap">
      <Button asChild variant="outline">
        <a href={downloadUrl(runId, 'evidence')}>
          <FileArchive aria-hidden="true" />
          Evidence
        </a>
      </Button>
      {hasRelease && (
        <Button asChild>
          <a href={downloadUrl(runId, 'release')}>
            <Download aria-hidden="true" />
            Download protected data
          </a>
        </Button>
      )}
    </HStack>
  )
}
