# neptune-repro-first-query-empty

Reproduces a Neptune Bolt driver issue where the first read after a write returns empty results.

## Problem

When using the Neo4j Bolt driver against Amazon Neptune:

1. Write a node via the **writer** endpoint
2. Wait for replication (longer than `ClusterReplicaLagMaximum`)
3. Read the node via the **reader** endpoint

The first read query returns **zero results**, even though the node was successfully written and replication should have completed.

## Prerequisites

- Node.js >= 20.19.6
  - Corepack
- An Amazon Neptune cluster with writer and reader Bolt endpoints

## Setup

```sh
corepack enable && corepack install
pnpm install
```

## Usage

```sh
pnpm start <writer-url> <reader-url> [options]
```

### Arguments

| Argument       | Description                        |
| -------------- | ---------------------------------- |
| `<writer-url>` | Bolt URL for the writer endpoint   |
| `<reader-url>` | Bolt URL for the reader endpoint   |

### Options

| Option                    | Description                                           | Default |
| ------------------------- | ----------------------------------------------------- | ------- |
| `-d, --delay <ms>`        | Delay in ms between write and read                    | `50`    |
| `-l, --log-level <level>` | Neo4j driver logging level (error, warn, info, debug) | `info`  |

### Example

```sh
pnpm start bolt+ssc://my-cluster.cluster-xxx.us-east-1.neptune.amazonaws.com:8182 \
           bolt+ssc://my-cluster.cluster-ro-xxx.us-east-1.neptune.amazonaws.com:8182 \
           --delay 100
```

### Expected output

```text
Write result count: 1
Waited 50ms
Read result count: 1
```

### Actual output (demonstrating the bug)

```text
Write result count: 1
Waited 50ms
Read result count: 0
```

## License

MPL-2.0
