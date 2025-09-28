// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {FHE, euint32, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title ResumeNFT - NFT 简历卡（单合约，包含 FHE 技能背书计数与授权）
/// @notice 演示与 Zama 官方 FHEVM 用法一致的加密输入、密文计算与解密授权。
contract ResumeNFT is ERC721, Ownable, SepoliaConfig {
    using Strings for uint256;

    struct ResumeMeta {
        string did; // 去中心化身份标识（可选）
        string uri; // 外部存储的 Metadata（IPFS/Arweave 等）
    }

    // tokenId => 简历元数据
    mapping(uint256 => ResumeMeta) private _resumeMeta;

    // tokenId => 技能背书密文计数（euint32）
    mapping(uint256 => euint32) private _endorseCount;

    // 简单自增 tokenId
    uint256 private _nextTokenId = 1;

    constructor() ERC721("ResumeNFT", "RSM") Ownable(msg.sender) {}

    /// @notice 铸造简历 NFT，并初始化元数据与背书计数（未初始化密文）
    function mintResume(address to, string calldata did, string calldata metadataURI) external returns (uint256 tokenId) {
        tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _resumeMeta[tokenId] = ResumeMeta({did: did, uri: metadataURI});
        // _endorseCount[tokenId] 默认为未初始化（ZeroHash），首次增加时再进行密文运算
    }

    /// @notice 获取某简历 NFT 的密文背书计数句柄
    function getEncryptedEndorseCount(uint256 tokenId) external view returns (euint32) {
        require(ownerOf(tokenId) != address(0), "ResumeNFT: token not exist");
        return _endorseCount[tokenId];
    }

    /// @notice 使用 FHE 外部加密输入，对某简历进行技能背书计数增加
    /// @dev 与官方示例一致：以 externalEuint32 + inputProof 作为入参，合约内 fromExternal，再密文加法并授权解密
    function endorse(
        uint256 tokenId,
        externalEuint32 inputEuint32,
        bytes calldata inputProof
    ) external {
        require(ownerOf(tokenId) != address(0), "ResumeNFT: token not exist");

        // 将外部输入转为内部密文
        euint32 inc = FHE.fromExternal(inputEuint32, inputProof);

        // 在密文上进行加法
        _endorseCount[tokenId] = FHE.add(_endorseCount[tokenId], inc);

        // 授权本合约与调用者可解密最新句柄
        FHE.allowThis(_endorseCount[tokenId]);
        FHE.allow(_endorseCount[tokenId], msg.sender);
    }

    /// @notice 元数据读接口
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(ownerOf(tokenId) != address(0), "ResumeNFT: token not exist");
        return _resumeMeta[tokenId].uri;
    }

    function getDID(uint256 tokenId) external view returns (string memory) {
        require(ownerOf(tokenId) != address(0), "ResumeNFT: token not exist");
        return _resumeMeta[tokenId].did;
    }
}


