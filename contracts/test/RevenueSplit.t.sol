// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {RevenueSplit} from "../src/RevenueSplit.sol";

/// Stands in for an HTS token's ERC-20 facade and HIP-719 associate().
contract MockHtsToken {
    mapping(address => uint256) public balanceOf;
    uint256 public associateResponse = 22;

    function setAssociateResponse(uint256 rc) external {
        associateResponse = rc;
    }

    function associate() external view returns (uint256) {
        return associateResponse;
    }

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract RevenueSplitTest is Test {
    event Distributed(uint256 investorAmount, uint256 workerAmount, uint256 totalRepaid);

    MockHtsToken token = new MockHtsToken();
    address investor = makeAddr("investor");
    address worker = makeAddr("worker");

    function deploy(uint256 shareBps, uint256 cap) internal returns (RevenueSplit) {
        return new RevenueSplit(address(token), investor, worker, shareBps, cap);
    }

    function test_NormalSplit() public {
        RevenueSplit split = deploy(1250, 10_000);
        token.mint(address(split), 1000);

        vm.expectEmit(address(split));
        emit Distributed(125, 875, 125);
        split.distribute();

        assertEq(token.balanceOf(investor), 125);
        assertEq(token.balanceOf(worker), 875);
        assertEq(token.balanceOf(address(split)), 0);
        assertEq(split.totalRepaid(), 125);
        assertFalse(split.capReached());
    }

    function test_CapReachedMidDistribution() public {
        RevenueSplit split = deploy(2000, 150);
        token.mint(address(split), 500);
        split.distribute(); // 100 to investor
        token.mint(address(split), 500);

        vm.expectEmit(address(split));
        emit Distributed(50, 450, 150);
        split.distribute(); // 20% would be 100, only 50 left under the cap

        assertEq(token.balanceOf(investor), 150);
        assertEq(token.balanceOf(worker), 850);
        assertTrue(split.capReached());
    }

    function test_AfterCapEverythingGoesToWorker() public {
        RevenueSplit split = deploy(2000, 100);
        token.mint(address(split), 1000);
        split.distribute();
        token.mint(address(split), 1000);

        vm.expectEmit(address(split));
        emit Distributed(0, 1000, 100);
        split.distribute();

        assertEq(token.balanceOf(investor), 100);
        assertEq(token.balanceOf(worker), 1900);
    }

    function test_ZeroBalance() public {
        RevenueSplit split = deploy(1250, 10_000);

        vm.expectEmit(address(split));
        emit Distributed(0, 0, 0);
        split.distribute();

        assertEq(token.balanceOf(investor), 0);
        assertEq(token.balanceOf(worker), 0);
    }

    function test_RevertsWhenAssociationFails() public {
        token.setAssociateResponse(184);
        vm.expectRevert(abi.encodeWithSelector(RevenueSplit.AssociateFailed.selector, 184));
        deploy(1250, 10_000);
    }

    function test_RevertsOnInvalidTerms() public {
        vm.expectRevert(RevenueSplit.InvalidTerms.selector);
        deploy(0, 10_000);
        vm.expectRevert(RevenueSplit.InvalidTerms.selector);
        deploy(10_001, 10_000);
        vm.expectRevert(RevenueSplit.InvalidTerms.selector);
        deploy(1250, 0);
    }
}
