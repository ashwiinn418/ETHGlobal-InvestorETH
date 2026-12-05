// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// ERC-20 facade of an HTS token (HIP-218 / HIP-376).
interface IERC20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
}

/// Token association through the token's own address (HIP-719).
interface IHRC719 {
    function associate() external returns (uint256 responseCode);
}

/// Receives a worker agent's revenue and splits it: the investor gets `shareBps` of every
/// distribution until it has been repaid `capAmount` in total, the worker gets the rest.
contract RevenueSplit {
    uint256 private constant HTS_SUCCESS = 22;
    uint256 private constant BPS = 10_000;

    IERC20 public immutable token;
    address public immutable investor;
    address public immutable worker;
    uint256 public immutable shareBps;
    uint256 public immutable capAmount;
    uint256 public totalRepaid;

    event Distributed(uint256 investorAmount, uint256 workerAmount, uint256 totalRepaid);

    error InvalidTerms();
    error AssociateFailed(uint256 responseCode);
    error TransferFailed();

    constructor(address token_, address investor_, address worker_, uint256 shareBps_, uint256 capAmount_) {
        if (investor_ == address(0) || worker_ == address(0) || shareBps_ == 0 || shareBps_ > BPS || capAmount_ == 0) {
            revert InvalidTerms();
        }
        token = IERC20(token_);
        investor = investor_;
        worker = worker_;
        shareBps = shareBps_;
        capAmount = capAmount_;

        uint256 rc = IHRC719(token_).associate();
        if (rc != HTS_SUCCESS) revert AssociateFailed(rc);
    }

    /// Splits the whole current balance. Anyone can call it.
    function distribute() external {
        uint256 balance = token.balanceOf(address(this));
        uint256 toInvestor = (balance * shareBps) / BPS;
        uint256 owed = capAmount - totalRepaid;
        if (toInvestor > owed) toInvestor = owed;
        uint256 toWorker = balance - toInvestor;

        totalRepaid += toInvestor;
        if (toInvestor > 0) _send(investor, toInvestor);
        if (toWorker > 0) _send(worker, toWorker);
        emit Distributed(toInvestor, toWorker, totalRepaid);
    }

    function capReached() external view returns (bool) {
        return totalRepaid >= capAmount;
    }

    function _send(address to, uint256 amount) private {
        if (!token.transfer(to, amount)) revert TransferFailed();
    }
}
