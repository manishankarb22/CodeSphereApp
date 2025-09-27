const certificateService = require('../services/certificateService');
const Certificate = require('../models/Certificate');
const { validationResult } = require('express-validator');

class CertificateController {
  // Get user's certificates
  async getUserCertificates(req, res) {
    try {
      const userId = req.user._id;
      const { limit, sort } = req.query;
      
      const options = {};
      if (limit) options.limit = parseInt(limit);
      if (sort) options.sort = JSON.parse(sort);

      const result = await certificateService.getUserCertificates(userId, options);

      if (result.success) {
        res.json({
          success: true,
          data: result
        });
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Error getting user certificates:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get certificates',
        error: error.message
      });
    }
  }

  // Download certificate PDF
  async downloadCertificate(req, res) {
    try {
      const { certificateId } = req.params;
      const userId = req.user._id;
      
      const result = await certificateService.getCertificate(certificateId, userId);

      if (!result.success) {
        return res.status(404).json(result);
      }

      if (!result.pdfFilePath) {
        return res.status(404).json({
          success: false,
          message: 'Certificate PDF not found'
        });
      }

      // Set headers for PDF download
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="certificate_${result.certificate.certificateId}.pdf"`);
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      
      // Check if file exists on disk first
      const fs = require('fs');
      if (fs.existsSync(result.pdfFilePath)) {
        // Stream the PDF file from disk
        const stream = fs.createReadStream(result.pdfFilePath);
        stream.pipe(res);
        
        stream.on('error', (error) => {
          console.error('Error streaming certificate:', error);
          if (!res.headersSent) {
            res.status(500).json({
              success: false,
              message: 'Error downloading certificate'
            });
          }
        });
      } else if (result.certificate.pdf?.data) {
        // Fallback to binary data from database
        console.log('File not found on disk, serving from database binary data');
        res.send(result.certificate.pdf.data);
      } else {
        return res.status(404).json({
          success: false,
          message: 'Certificate PDF not found on server or in database'
        });
      }

    } catch (error) {
      console.error('Error downloading certificate:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to download certificate',
        error: error.message
      });
    }
  }

  // View certificate details
  async viewCertificate(req, res) {
    try {
      const { certificateId } = req.params;
      const userId = req.user._id;
      
      const result = await certificateService.getCertificate(certificateId, userId);

      if (!result.success) {
        return res.status(404).json(result);
      }

      // Return certificate details without sensitive info
      const certificate = {
        _id: result.certificate._id,
        certificateId: result.certificate.certificateId,
        title: result.certificate.title,
        description: result.certificate.description,
        type: result.certificate.type,
        recipient: result.certificate.recipient,
        course: result.certificate.course,
        achievements: result.certificate.achievements,
        issuedAt: result.certificate.issuedAt,
        status: result.certificate.status,
        verification: {
          verificationCode: result.certificate.verification.verificationCode,
          publicUrl: result.certificate.verification.publicUrl,
          qrCode: result.certificate.verification.qrCode
        },
        metadata: result.certificate.metadata,
        sharing: result.certificate.sharing
      };

      res.json({
        success: true,
        data: certificate
      });

    } catch (error) {
      console.error('Error viewing certificate:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to view certificate',
        error: error.message
      });
    }
  }

  // Public certificate verification
  async verifyCertificate(req, res) {
    try {
      const { verificationCode } = req.params;
      
      if (!verificationCode) {
        return res.status(400).json({
          success: false,
          message: 'Verification code is required'
        });
      }

      const result = await certificateService.verifyCertificate(verificationCode);
      res.json(result);

    } catch (error) {
      console.error('Error verifying certificate:', error);
      res.status(500).json({
        success: false,
        message: 'Verification failed',
        error: error.message
      });
    }
  }

  // Share certificate on social media
  async shareCertificate(req, res) {
    try {
      const { certificateId } = req.params;
      const { platform, url } = req.body;
      const userId = req.user._id;

      const certificate = await Certificate.findOne({ _id: certificateId, userId });
      if (!certificate) {
        return res.status(404).json({
          success: false,
          message: 'Certificate not found'
        });
      }

      // Record the share
      await certificate.recordShare(platform, url);

      res.json({
        success: true,
        message: 'Certificate shared successfully',
        data: {
          platform,
          sharedAt: new Date(),
          shareCount: certificate.sharing.sharedOn.length
        }
      });

    } catch (error) {
      console.error('Error sharing certificate:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to share certificate',
        error: error.message
      });
    }
  }

  // Admin: Get all certificates with filters
  async getAllCertificates(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        topicId,
        userId,
        dateFrom,
        dateTo,
        search
      } = req.query;

      const filter = {};
      
      if (status) filter.status = status;
      if (topicId) filter.topicId = topicId;
      if (userId) filter.userId = userId;
      
      if (dateFrom || dateTo) {
        filter.issuedAt = {};
        if (dateFrom) filter.issuedAt.$gte = new Date(dateFrom);
        if (dateTo) filter.issuedAt.$lte = new Date(dateTo);
      }

      if (search) {
        filter.$or = [
          { 'recipient.name': { $regex: search, $options: 'i' } },
          { 'recipient.email': { $regex: search, $options: 'i' } },
          { 'course.title': { $regex: search, $options: 'i' } },
          { certificateId: { $regex: search, $options: 'i' } }
        ];
      }

      const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        sort: { issuedAt: -1 },
        populate: [
          { path: 'userId', select: 'name email' },
          { path: 'topicId', select: 'title category' }
        ]
      };

      const certificates = await Certificate.paginate(filter, options);

      // Calculate statistics
      const stats = await Certificate.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
            revoked: { $sum: { $cond: [{ $eq: ['$status', 'revoked'] }, 1, 0] } },
            thisMonth: {
              $sum: {
                $cond: [
                  { $gte: ['$issuedAt', new Date(new Date().getFullYear(), new Date().getMonth(), 1)] },
                  1,
                  0
                ]
              }
            }
          }
        }
      ]);

      res.json({
        success: true,
        data: {
          certificates: certificates.docs,
          pagination: {
            totalDocs: certificates.totalDocs,
            limit: certificates.limit,
            totalPages: certificates.totalPages,
            page: certificates.page,
            hasPrevPage: certificates.hasPrevPage,
            hasNextPage: certificates.hasNextPage
          },
          stats: stats[0] || {
            total: 0,
            active: 0,
            revoked: 0,
            thisMonth: 0
          }
        }
      });

    } catch (error) {
      console.error('Error getting all certificates:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get certificates',
        error: error.message
      });
    }
  }

  // Admin: Revoke certificate
  async revokeCertificate(req, res) {
    try {
      const { certificateId } = req.params;
      const { reason } = req.body;
      const revokedBy = req.user._id;

      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const result = await certificateService.revokeCertificate(certificateId, revokedBy, reason);
      
      if (result.success) {
        res.json(result);
      } else {
        res.status(400).json(result);
      }

    } catch (error) {
      console.error('Error revoking certificate:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to revoke certificate',
        error: error.message
      });
    }
  }

  // Admin: Generate batch certificates
  async generateBatchCertificates(req, res) {
    try {
      const { topicId } = req.params;
      const { userIds } = req.body;

      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      if (!Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'User IDs array is required and cannot be empty'
        });
      }

      const result = await certificateService.generateBatchCertificates(topicId, userIds);
      res.json(result);

    } catch (error) {
      console.error('Error generating batch certificates:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate batch certificates',
        error: error.message
      });
    }
  }

  // Get certificate analytics
  async getCertificateAnalytics(req, res) {
    try {
      const { period = '30d' } = req.query;
      
      // Calculate date range
      let dateFrom = new Date();
      switch (period) {
        case '7d':
          dateFrom.setDate(dateFrom.getDate() - 7);
          break;
        case '30d':
          dateFrom.setDate(dateFrom.getDate() - 30);
          break;
        case '90d':
          dateFrom.setDate(dateFrom.getDate() - 90);
          break;
        case '1y':
          dateFrom.setFullYear(dateFrom.getFullYear() - 1);
          break;
        default:
          dateFrom.setDate(dateFrom.getDate() - 30);
      }

      const [
        totalStats,
        topicStats,
        timelineStats,
        recentCertificates
      ] = await Promise.all([
        // Total statistics
        Certificate.aggregate([
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
              revoked: { $sum: { $cond: [{ $eq: ['$status', 'revoked'] }, 1, 0] } },
              avgScore: { $avg: '$achievements.finalScore' },
              totalViews: { $sum: '$sharing.views' },
              totalShares: { $sum: { $size: '$sharing.sharedOn' } }
            }
          }
        ]),

        // By topic statistics
        Certificate.aggregate([
          { $match: { issuedAt: { $gte: dateFrom } } },
          {
            $lookup: {
              from: 'topics',
              localField: 'topicId',
              foreignField: '_id',
              as: 'topic'
            }
          },
          { $unwind: '$topic' },
          {
            $group: {
              _id: '$topicId',
              topicTitle: { $first: '$topic.title' },
              count: { $sum: 1 },
              avgScore: { $avg: '$achievements.finalScore' }
            }
          },
          { $sort: { count: -1 } },
          { $limit: 10 }
        ]),

        // Timeline statistics
        Certificate.aggregate([
          { $match: { issuedAt: { $gte: dateFrom } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m-%d',
                  date: '$issuedAt'
                }
              },
              count: { $sum: 1 }
            }
          },
          { $sort: { '_id': 1 } }
        ]),

        // Recent certificates
        Certificate.find({ issuedAt: { $gte: dateFrom } })
          .populate('userId', 'name email')
          .populate('topicId', 'title')
          .sort({ issuedAt: -1 })
          .limit(10)
          .select('certificateId recipient course achievements issuedAt status')
      ]);

      const analytics = {
        overview: totalStats[0] || {
          total: 0,
          active: 0,
          revoked: 0,
          avgScore: 0,
          totalViews: 0,
          totalShares: 0
        },
        byTopic: topicStats,
        timeline: timelineStats,
        recentCertificates: recentCertificates.map(cert => ({
          certificateId: cert.certificateId,
          recipient: cert.recipient.name,
          course: cert.course.title,
          score: cert.achievements.finalScore,
          issuedAt: cert.issuedAt,
          status: cert.status
        }))
      };

      res.json({
        success: true,
        data: analytics,
        period
      });

    } catch (error) {
      console.error('Error getting certificate analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get certificate analytics',
        error: error.message
      });
    }
  }
}

module.exports = new CertificateController();
