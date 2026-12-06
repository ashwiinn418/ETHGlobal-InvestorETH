# contracts

`RevenueSplit.sol` is deployed once per deal on Hedera EVM. It associates itself with tUSDC (HIP-719). `distribute()` sends the investor its share of each balance until the cap is repaid and sends the rest to the worker. Built and tested with Foundry. `forge build` must run before the investor deploys a split, because the agents read the compiled artifact from `out/`.

```
forge build
forge test
```
