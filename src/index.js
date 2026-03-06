import { createRequire } from 'node:module';
import { Command } from 'commander';
import { auth, driver } from 'neo4j-driver-lite';

const require = createRequire(import.meta.url);
const pkg = require('../package.json', { with: { type: 'json' } });

const WRITE_THEN_READ_DELAY_MS_DEFAULT = 50;
const NEO4J_LOG_LEVEL_DEFAULT = 'info';

const program = new Command();

program
  .name(pkg.name)
  .description(pkg.description)
  .version(pkg.version)
  .argument('<writer-url>', 'Bolt URL for the writer endpoint')
  .argument('<reader-url>', 'Bolt URL for the reader endpoint')
  .option(
    '-d, --delay <ms>',
    'Delay in ms between write and read',
    WRITE_THEN_READ_DELAY_MS_DEFAULT.toString(),
  )
  .option(
    '-l, --log-level <level>',
    'Neo4j driver logging level (error, warn, info, debug)',
    NEO4J_LOG_LEVEL_DEFAULT,
  )
  .parse();

const [writerUrl, readerUrl] = program.args;
const { delay: delayStr, logLevel } = program.opts();
const delay = Number(delayStr);

const createDriver = (url) =>
  driver(url, auth.none(), {
    logging: {
      logger: (level, message) => console.log('[%s] %s', level.padEnd(5), message),
      level: logLevel,
    },
  });

// Create drivers
const writerDriver = createDriver(writerUrl);
const readerDriver = createDriver(readerUrl);

// Verify connectivity
await writerDriver.verifyConnectivity();
await readerDriver.verifyConnectivity();

// Write test node - be sure to start with 0 `Test` nodes
const writeResult = await writerDriver.executeQuery(
  'CREATE (test:Test) RETURN test',
  {},
  { routing: 'WRITE' },
);
console.log('Write result count: %d', writeResult.records.length);

// Sleep for longer than `ClusterReplicaLagMaximum`
await new Promise((resolve) => setTimeout(resolve, delay));
console.log('Waited %dms', delay);

// Try to read test node - should read 1 `Test` node
const readResult = await readerDriver.executeQuery(
  'MATCH (test:Test) RETURN test',
  {},
  { routing: 'READ' },
);
console.log('Read result count: %d', readResult.records.length);

// Close drivers
await writerDriver.close();
await readerDriver.close();
